import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import type {
  GoogleCallbackParameters,
  Profile as GoogleProfile,
  VerifyCallback,
} from 'passport-google-oauth20';
import type { Request } from 'express';
import User from '../models/User';
import AllowedTeacher from '../models/AllowedTeacher';

export const isGoogleOAuthConfigured = (): boolean => {
  const clientID = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  return Boolean(
    clientID &&
      clientID !== 'mock_client_id' &&
      clientSecret &&
      clientSecret !== 'mock_client_secret'
  );
};

export const googleAuthOptions = {
  scope: ['profile', 'email', 'https://www.googleapis.com/auth/calendar.events'],
  accessType: 'offline' as const,
  prompt: 'consent' as const,
  includeGrantedScopes: true,
};

const getGoogleProfileEmail = (profile: GoogleProfile): string | undefined =>
  profile.emails?.[0]?.value?.toLowerCase();

const getGoogleProfileAvatar = (profile: GoogleProfile): string =>
  profile.photos?.[0]?.value || '';

const getGoogleTokenExpiry = (params: GoogleCallbackParameters): Date | undefined =>
  params?.expires_in ? new Date(Date.now() + params.expires_in * 1000) : undefined;

const getGrantedScopes = (params: GoogleCallbackParameters): string[] | undefined =>
  params?.scope ? params.scope.split(' ').filter(Boolean) : undefined;

const configurePassport = () => {
  const clientID = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const callbackURL = process.env.GOOGLE_CALLBACK_URL;

  if (!isGoogleOAuthConfigured() || !callbackURL) {
    console.warn(
      'WARNING: Google OAuth credentials are not fully configured. Real Google login is disabled and only mock login should be used during development.'
    );
    return;
  }

  passport.use(
    new GoogleStrategy(
      {
        clientID: clientID!,
        clientSecret: clientSecret!,
        callbackURL,
        passReqToCallback: true,
      },
      async (
        req: Request,
        accessToken: string,
        refreshToken: string,
        params: GoogleCallbackParameters,
        profile: GoogleProfile,
        done: VerifyCallback
      ) => {
        try {
          const normalizedEmail = getGoogleProfileEmail(profile);
          if (!normalizedEmail) {
            return done(new Error('No email found in Google profile'), undefined);
          }

          const tokenExpiry = getGoogleTokenExpiry(params);
          const grantedScopes = getGrantedScopes(params);
          const avatar = getGoogleProfileAvatar(profile);

          
          const isAllowedTeacher = await AllowedTeacher.findOne({ email: normalizedEmail });

          let user = await User.findOne({
            $or: [{ googleId: profile.id }, { email: normalizedEmail }],
          }).select(
            '+googleAccessToken +googleRefreshToken +googleTokenExpiry +googleTokenScope'
          );

          if (user) {
            user.googleId = profile.id;
            user.name = profile.displayName || user.name;
            user.email = normalizedEmail;
            user.googleAccessToken = accessToken;
            if (refreshToken) {
              user.googleRefreshToken = refreshToken;
            }
            if (tokenExpiry) {
              user.googleTokenExpiry = tokenExpiry;
            }
            if (grantedScopes?.length) {
              user.googleTokenScope = grantedScopes;
            }
            if (isAllowedTeacher) {
              user.role = 'teacher';
            }
            user.avatar = avatar || user.avatar;
            user.lastLogin = new Date();
            await user.save();
          } else {
            const userCount = await User.countDocuments();
            const role =
              userCount === 0 ||
              normalizedEmail.includes('teacher') ||
              Boolean(isAllowedTeacher)
                ? 'teacher'
                : 'candidate';

            user = await User.create({
              googleId: profile.id,
              googleAccessToken: accessToken,
              googleRefreshToken: refreshToken || undefined,
              googleTokenExpiry: tokenExpiry,
              googleTokenScope: grantedScopes,
              name: profile.displayName || 'Google User',
              email: normalizedEmail,
              avatar,
              role,
              lastLogin: new Date(),
            });
          }

          void req;

          return done(null, user);
        } catch (error) {
          return done(error, undefined);
        }
      }
    )
  );
};

export default configurePassport;
