import amqp from 'amqplib';

const RABBITMQ_URL = process.env.RABBITMQ_URL || 'amqp://localhost:5672';
const EXPORT_QUEUE = 'export-jobs';
const PREFETCH_COUNT = 3;

let channelModel: amqp.ChannelModel | null = null;
let channel: amqp.Channel | null = null;

export async function connect(): Promise<void> {
  try {
    channelModel = await amqp.connect(RABBITMQ_URL);
    channel = await channelModel.createChannel();

    await channel.assertQueue(EXPORT_QUEUE, {
      durable: true,
      arguments: {
        'x-dead-letter-exchange': 'export-jobs-dlx',
        'x-dead-letter-routing-key': 'export-jobs-dlq',
        'x-message-ttl': 300000,
        'x-max-retries': 3,
      },
    });

    await channel.prefetch(PREFETCH_COUNT);

    channel.on('close', () => {
      console.error('RabbitMQ channel closed');
      channel = null;
    });

    channelModel.on('close', () => {
      console.error('RabbitMQ connection closed');
      channelModel = null;
      channel = null;
    });

    channelModel.on('error', (err) => {
      console.error('RabbitMQ connection error:', err);
    });

    console.log('Connected to RabbitMQ');
  } catch (err) {
    console.error('Failed to connect to RabbitMQ:', err);
    throw err;
  }
}

export async function publishExportJob(job: {
  jobId: string;
  projectId: string;
  format: string;
  storyJSON: string;
  userId: string;
}): Promise<void> {
  if (!channel) {
    throw new Error('RabbitMQ channel not available');
  }

  const message = Buffer.from(JSON.stringify(job));

  channel.sendToQueue(EXPORT_QUEUE, message, {
    persistent: true,
    contentType: 'application/json',
    timestamp: Date.now(),
  });
}

export async function consumeExportJobs(
  handler: (job: {
    jobId: string;
    projectId: string;
    format: string;
    storyJSON: string;
    userId: string;
  }) => Promise<void>
): Promise<void> {
  if (!channel) {
    throw new Error('RabbitMQ channel not available');
  }

  await channel.consume(
    EXPORT_QUEUE,
    async (msg) => {
      if (!msg) return;

      try {
        const content = msg.content.toString();
        const job = JSON.parse(content);

        if (!job.jobId || !job.projectId || !job.format || !job.storyJSON) {
          console.error('Invalid job message:', job);
          if (channel) channel.nack(msg, false, false);
          return;
        }

        await handler(job);
        if (channel) channel.ack(msg);
      } catch (err) {
        console.error('Error processing export job:', err);

        const retryCount = (msg.properties.headers?.['x-retry-count'] as number) || 0;
        if (retryCount < 3 && channel) {
          const headers = { ...msg.properties.headers, 'x-retry-count': retryCount + 1 };
          channel.publish('', EXPORT_QUEUE, msg.content, {
            persistent: true,
            headers,
            timestamp: Date.now(),
          });
          channel.ack(msg);
        } else if (channel) {
          channel.nack(msg, false, false);
        }
      }
    },
    { noAck: false }
  );
}

export async function ackMessage(message: amqp.ConsumeMessage): Promise<void> {
  if (channel) {
    channel.ack(message);
  }
}

export async function nackMessage(
  message: amqp.ConsumeMessage,
  requeue: boolean = false
): Promise<void> {
  if (channel) {
    channel.nack(message, false, requeue);
  }
}

export async function close(): Promise<void> {
  try {
    if (channel) {
      await channel.close();
    }
    if (channelModel) {
      await channelModel.close();
    }
  } catch (err) {
    console.error('Error closing RabbitMQ connection:', err);
  }
}
