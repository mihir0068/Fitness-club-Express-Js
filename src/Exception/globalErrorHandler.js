import { Prisma } from '@prisma/client';

export function globalErrorHandler(err, req, res, next) {
  console.error(err);

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002':
        const fields = err.meta?.target?.join(', ') || 'field';
        return res.status(400).json({
          error: `Record with the same ${fields} already exists.`,
        });

      default:
        return res.status(500).json({
          error: 'Database error occurred.',
          details: err.message,
        });
    }
  }

  return res.status(500).json({
    error: err.message || 'Internal Server Error',
  });
}
