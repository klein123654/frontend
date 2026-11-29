import type { AuthUser } from '@/types/user'

/**
 * Where "List a property" should take someone: visitors and buyers apply for
 * publisher access, owners and brokers go straight to the new-listing form,
 * and administrators (who do not publish) get no link.
 */
export function listPropertyPath(user: Pick<AuthUser, 'role'> | null | undefined): string | null {
  switch (user?.role) {
    case 'owner':
      return '/owner/properties/create'
    case 'broker':
      return '/broker/listings/create'
    case 'admin':
      return null
    default:
      return '/publisher/apply'
  }
}
