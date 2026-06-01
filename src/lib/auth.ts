import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { db } from '@/lib/db'

const JWT_SECRET = process.env.JWT_SECRET || 'dcms-secret-key-change-in-production'
const JWT_EXPIRES_IN = '7d'

/**
 * Hash a plain-text password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(12)
  return bcrypt.hash(password, salt)
}

/**
 * Verify a plain-text password against a bcrypt hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

/**
 * Generate a JWT token for a user
 */
export function generateToken(payload: { userId: string; role: string }): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN })
}

/**
 * Verify and decode a JWT token.
 * Returns the decoded payload or null if invalid/expired.
 */
export function verifyToken(token: string): { userId: string; role: string } | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; role: string }
    return decoded
  } catch {
    return null
  }
}

/**
 * Extract authenticated user info from the Authorization header.
 * Returns user info including clinicId and permissions for employees,
 * or null if the token is missing/invalid.
 */
export async function getAuthUser(
  request: Request
): Promise<{ userId: string; role: string; clinicId?: string; permissions?: string[] } | null> {
  const authHeader = request.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return null
  }

  const token = authHeader.substring(7)
  const decoded = verifyToken(token)
  if (!decoded) {
    return null
  }

  // Verify user still exists and is active
  const user = await db.user.findUnique({
    where: { id: decoded.userId },
    select: {
      id: true,
      role: true,
      isActive: true,
      employee: {
        select: {
          clinicId: true,
          role: {
            select: {
              permissions: {
                select: {
                  permission: {
                    select: { name: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  })

  if (!user || !user.isActive) {
    return null
  }

  const result: { userId: string; role: string; clinicId?: string; permissions?: string[] } = {
    userId: user.id,
    role: user.role as string,
  }

  // If user is an employee, include clinicId and permissions
  if (user.employee) {
    result.clinicId = user.employee.clinicId
    result.permissions = user.employee.role?.permissions.map((p) => p.permission.name) ?? []
  }

  return result
}
