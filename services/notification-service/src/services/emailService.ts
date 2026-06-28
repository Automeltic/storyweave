import nodemailer, { Transporter } from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

let transporter: Transporter | null = null;

export function createTransport(): Transporter {
  if (transporter) return transporter;

  const useTestAccount = process.env.SMTP_HOST === undefined || process.env.SMTP_HOST === '';

  if (useTestAccount) {
    console.log('No SMTP config found, using ethereal.email test account');
    return transporter!;
  }

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST!,
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER!,
      pass: process.env.SMTP_PASS!,
    },
  });

  return transporter;
}

export async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  const transport = createTransport();
  const from = process.env.SMTP_FROM || 'noreply@storyweave.app';

  try {
    const info = await transport.sendMail({
      from,
      to,
      subject,
      html,
    });

    console.log(`Email sent: ${info.messageId} to ${to}`);

    if (process.env.NODE_ENV !== 'production' && info.messageId) {
      console.log(`Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
    }
  } catch (error) {
    console.error('Failed to send email:', error);
    throw error;
  }
}

export async function sendInviteEmail(
  email: string,
  inviterName: string,
  projectName: string,
  inviteLink: string
): Promise<void> {
  const subject = `${inviterName} invited you to "${projectName}" on StoryWeave`;
  const html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 0;">
      <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 8px; overflow: hidden; margin-top: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
          <h1 style="color: #ffffff; margin: 0; font-size: 24px;">StoryWeave</h1>
        </div>
        <div style="padding: 30px;">
          <h2 style="color: #333333; margin-top: 0;">You're Invited!</h2>
          <p style="color: #555555; line-height: 1.6; font-size: 16px;">
            <strong>${inviterName}</strong> has invited you to collaborate on the project
            <strong>"${projectName}"</strong>.
          </p>
          <p style="color: #555555; line-height: 1.6; font-size: 16px;">
            Click the button below to accept the invitation and start collaborating.
          </p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${inviteLink}"
               style="display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 16px; font-weight: bold;">
              Accept Invitation
            </a>
          </div>
          <p style="color: #999999; font-size: 14px; line-height: 1.4;">
            If you did not expect this invitation, you can safely ignore this email.
          </p>
        </div>
        <div style="background-color: #f8f8f8; padding: 15px 30px; text-align: center; border-top: 1px solid #eeeeee;">
          <p style="color: #999999; font-size: 12px; margin: 0;">
            &copy; ${new Date().getFullYear()} StoryWeave. All rights reserved.
          </p>
        </div>
      </div>
    </body>
    </html>
  `;

  await sendEmail(email, subject, html);
}

export async function sendCommentEmail(
  email: string,
  commentAuthor: string,
  projectName: string,
  commentPreview: string,
  projectLink: string
): Promise<void> {
  const subject = `${commentAuthor} commented on "${projectName}"`;
  const html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 0;">
      <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 8px; overflow: hidden; margin-top: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
          <h1 style="color: #ffffff; margin: 0; font-size: 24px;">StoryWeave</h1>
        </div>
        <div style="padding: 30px;">
          <h2 style="color: #333333; margin-top: 0;">New Comment</h2>
          <p style="color: #555555; line-height: 1.6; font-size: 16px;">
            <strong>${commentAuthor}</strong> commented on <strong>"${projectName}"</strong>:
          </p>
          <div style="background-color: #f9f9f9; border-left: 4px solid #667eea; padding: 15px; margin: 20px 0; border-radius: 4px;">
            <p style="color: #444444; line-height: 1.5; font-size: 15px; margin: 0; font-style: italic;">
              "${commentPreview}"
            </p>
          </div>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${projectLink}"
               style="display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 16px; font-weight: bold;">
              View Comment
            </a>
          </div>
        </div>
        <div style="background-color: #f8f8f8; padding: 15px 30px; text-align: center; border-top: 1px solid #eeeeee;">
          <p style="color: #999999; font-size: 12px; margin: 0;">
            &copy; ${new Date().getFullYear()} StoryWeave. All rights reserved.
          </p>
        </div>
      </div>
    </body>
    </html>
  `;

  await sendEmail(email, subject, html);
}

export async function sendExportReadyEmail(
  email: string,
  projectName: string,
  format: string,
  downloadLink: string
): Promise<void> {
  const subject = `Your export of "${projectName}" is ready`;
  const html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 0;">
      <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 8px; overflow: hidden; margin-top: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
          <h1 style="color: #ffffff; margin: 0; font-size: 24px;">StoryWeave</h1>
        </div>
        <div style="padding: 30px;">
          <h2 style="color: #333333; margin-top: 0;">Export Complete</h2>
          <p style="color: #555555; line-height: 1.6; font-size: 16px;">
            Your project <strong>"${projectName}"</strong> has been exported as
            <strong>${format.toUpperCase()}</strong> and is ready for download.
          </p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${downloadLink}"
               style="display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 16px; font-weight: bold;">
              Download Export
            </a>
          </div>
          <p style="color: #999999; font-size: 14px; line-height: 1.4;">
            This download link will expire in 24 hours.
          </p>
        </div>
        <div style="background-color: #f8f8f8; padding: 15px 30px; text-align: center; border-top: 1px solid #eeeeee;">
          <p style="color: #999999; font-size: 12px; margin: 0;">
            &copy; ${new Date().getFullYear()} StoryWeave. All rights reserved.
          </p>
        </div>
      </div>
    </body>
    </html>
  `;

  await sendEmail(email, subject, html);
}
