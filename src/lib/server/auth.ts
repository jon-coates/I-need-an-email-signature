import 'server-only'
import { betterAuth } from 'better-auth'
import { magicLink } from 'better-auth/plugins/magic-link'
import { headers } from 'next/headers'
import { cache } from 'react'
import { SITE } from '@/lib/site'
import { db } from './db'
import { sendSignInLink } from './mail'

const env = process.env
const google = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET)
const github = Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET)
const email = Boolean(env.RESEND_API_KEY) || env.NODE_ENV !== 'production'

export interface SignInWays {
  google: boolean
  github: boolean
  email: boolean
}
export const signInWays: SignInWays = { google, github, email }

/** Accounts are optional. Off, the builder still does everything but save to the server. */
export const accountsEnabled = Boolean(env.DATABASE_URL && env.BETTER_AUTH_SECRET && (google || github || email))

const create = () =>
  betterAuth({
    appName: SITE.name,
    baseURL: SITE.url,
    secret: env.BETTER_AUTH_SECRET,
    database: db(),
    socialProviders: {
      ...(google && {
        google: {
          clientId: env.GOOGLE_CLIENT_ID!,
          clientSecret: env.GOOGLE_CLIENT_SECRET!,
        },
      }),
      ...(github && {
        github: {
          clientId: env.GITHUB_CLIENT_ID!,
          clientSecret: env.GITHUB_CLIENT_SECRET!,
        },
      }),
    },
    user: { deleteUser: { enabled: true } },
    session: { expiresIn: 60 * 60 * 24 * 60 },
    rateLimit: { enabled: true, storage: 'database' },
    plugins: email
      ? [
          magicLink({
            expiresIn: 60 * 15,
            storeToken: 'hashed',
            sendMagicLink: ({ email: to, url }) => sendSignInLink(to, url),
          }),
        ]
      : [],
  })

let instance: ReturnType<typeof create> | null = null
export function auth() {
  if (!accountsEnabled) throw new Error('Accounts are not set up')
  instance ??= create()
  return instance
}

export interface Person {
  id: string
  email: string
  name: string
}

export const currentPerson = cache(async (): Promise<Person | null> => {
  if (!accountsEnabled) return null
  const session = await auth().api.getSession({ headers: await headers() })
  return session
    ? {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
      }
    : null
})
