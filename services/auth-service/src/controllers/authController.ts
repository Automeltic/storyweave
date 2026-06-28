import { Request, Response } from 'express';
import { z } from 'zod';
import axios from 'axios';
import { hashPassword, comparePassword } from '../utils/passwordUtils';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken, blacklistRefreshToken } from '../services/tokenService';
import { createUser, findUserByEmail, findUserById, findUserByOAuth, updateUser, User } from '../services/userService';

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  displayName: z.string().min(1).max(255),
  avatarUrl: z.string().url().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

const oauthSchema = z.object({
  code: z.string().min(1),
  redirectUri: z.string().optional(),
});

interface AuthPayload {
  user: {
    id: string;
    email: string;
    displayName: string;
    avatarUrl: string | null;
    role: string;
  };
  accessToken: string;
  refreshToken: string;
}

function buildAuthPayload(user: User): AuthPayload {
  const accessToken = generateAccessToken({ id: user.id, email: user.email, role: user.role });
  const refreshToken = generateRefreshToken({ id: user.id, email: user.email, role: user.role, refreshTokenVersion: user.refresh_token_version });
  return {
    user: {
      id: user.id,
      email: user.email,
      displayName: user.display_name,
      avatarUrl: user.avatar_url,
      role: user.role,
    },
    accessToken,
    refreshToken,
  };
}

export async function signup(req: Request, res: Response): Promise<void> {
  try {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }

    const { email, password, displayName, avatarUrl } = parsed.data;

    const existing = await findUserByEmail(email);
    if (existing) {
      res.status(409).json({ error: 'Email already registered' });
      return;
    }

    const passwordHash = await hashPassword(password);
    const user = await createUser({
      email,
      password_hash: passwordHash,
      display_name: displayName,
      avatar_url: avatarUrl,
    });

    await updateUser(user.id, { last_login_at: new Date() });

    res.status(201).json(buildAuthPayload(user));
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }

    const { email, password } = parsed.data;

    const user = await findUserByEmail(email);
    if (!user || !user.password_hash) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const valid = await comparePassword(password, user.password_hash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    await updateUser(user.id, { last_login_at: new Date() });

    res.json(buildAuthPayload(user));
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function loginWithGoogle(req: Request, res: Response): Promise<void> {
  try {
    const parsed = oauthSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }

    const { code, redirectUri } = parsed.data;

    const tokenResponse = await axios.post('https://oauth2.googleapis.com/token', {
      code,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri || process.env.GOOGLE_REDIRECT_URI,
      grant_type: 'authorization_code',
    });

    const accessToken = tokenResponse.data.access_token;

    const userInfoResponse = await axios.get('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    const { id: googleId, email, name, picture } = userInfoResponse.data;

    if (!email) {
      res.status(400).json({ error: 'Google account has no email' });
      return;
    }

    let user = await findUserByOAuth('google', googleId);
    if (!user) {
      user = await findUserByEmail(email);
      if (user) {
        user = await updateUser(user.id, {
          auth_provider: 'google',
          auth_provider_id: googleId,
          avatar_url: picture || user.avatar_url,
          last_login_at: new Date(),
        });
      } else {
        user = await createUser({
          email,
          display_name: name || email.split('@')[0],
          avatar_url: picture,
          auth_provider: 'google',
          auth_provider_id: googleId,
          is_verified: true,
        });
      }
    } else {
      user = await updateUser(user.id, {
        last_login_at: new Date(),
        avatar_url: picture || user.avatar_url,
      });
    }

    if (!user) {
      res.status(500).json({ error: 'Failed to create or find user' });
      return;
    }

    res.json(buildAuthPayload(user));
  } catch (err) {
    console.error('Google OAuth error:', err);
    res.status(500).json({ error: 'OAuth authentication failed' });
  }
}

export async function loginWithGithub(req: Request, res: Response): Promise<void> {
  try {
    const parsed = oauthSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }

    const { code } = parsed.data;

    const tokenResponse = await axios.post(
      'https://github.com/login/oauth/access_token',
      {
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
      },
      {
        headers: { Accept: 'application/json' },
      }
    );

    const accessToken = tokenResponse.data.access_token;

    const userInfoResponse = await axios.get('https://api.github.com/user', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    const { id: githubId, login, email: githubEmail, avatar_url } = userInfoResponse.data;

    let email = githubEmail;
    if (!email) {
      const emailsResponse = await axios.get('https://api.github.com/user/emails', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const primary = emailsResponse.data.find((e: any) => e.primary);
      email = primary ? primary.email : emailsResponse.data[0]?.email;
    }

    if (!email) {
      res.status(400).json({ error: 'GitHub account has no email' });
      return;
    }

    const githubIdStr = String(githubId);
    let user = await findUserByOAuth('github', githubIdStr);
    if (!user) {
      user = await findUserByEmail(email);
      if (user) {
        user = await updateUser(user.id, {
          auth_provider: 'github',
          auth_provider_id: githubIdStr,
          avatar_url: avatar_url || user.avatar_url,
          last_login_at: new Date(),
        });
      } else {
        user = await createUser({
          email,
          display_name: login || email.split('@')[0],
          avatar_url,
          auth_provider: 'github',
          auth_provider_id: githubIdStr,
          is_verified: true,
        });
      }
    } else {
      user = await updateUser(user.id, {
        last_login_at: new Date(),
        avatar_url: avatar_url || user.avatar_url,
      });
    }

    if (!user) {
      res.status(500).json({ error: 'Failed to create or find user' });
      return;
    }

    res.json(buildAuthPayload(user));
  } catch (err) {
    console.error('GitHub OAuth error:', err);
    res.status(500).json({ error: 'OAuth authentication failed' });
  }
}

export async function refresh(req: Request, res: Response): Promise<void> {
  try {
    const parsed = refreshSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }

    const { refreshToken } = parsed.data;

    const decoded = verifyRefreshToken(refreshToken);
    const user = await findUserById(decoded.userId);

    if (!user) {
      res.status(401).json({ error: 'User not found' });
      return;
    }

    if (decoded.version !== user.refresh_token_version) {
      res.status(401).json({ error: 'Refresh token version mismatch' });
      return;
    }

    await blacklistRefreshToken(refreshToken);

    const newAccessToken = generateAccessToken({ id: user.id, email: user.email, role: user.role });
    const newRefreshToken = generateRefreshToken({ id: user.id, email: user.email, role: user.role, refreshTokenVersion: user.refresh_token_version });

    res.json({ accessToken: newAccessToken, refreshToken: newRefreshToken });
  } catch (err) {
    console.error('Refresh error:', err);
    res.status(401).json({ error: 'Invalid or expired refresh token' });
  }
}

export async function logout(req: Request, res: Response): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      await blacklistRefreshToken(token);
    }

    const { refreshToken } = req.body;
    if (refreshToken) {
      await blacklistRefreshToken(refreshToken);
    }

    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    console.error('Logout error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getMe(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    const user = await findUserById(req.user.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({
      id: user.id,
      email: user.email,
      displayName: user.display_name,
      avatarUrl: user.avatar_url,
      role: user.role,
      authProvider: user.auth_provider,
      isVerified: user.is_verified,
      createdAt: user.created_at,
    });
  } catch (err) {
    console.error('GetMe error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function verify(req: Request, res: Response): Promise<void> {
  res.json({ message: 'Email verification is not yet implemented', verified: false });
}
