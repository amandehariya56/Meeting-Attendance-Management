import axios from 'axios';
import User from '../models/User';

export interface CalendarEventData {
  title: string;
  description?: string;
  startDateTime: Date;
  endDateTime: Date;
  attendeeEmails: string[];
}

export interface GoogleAuthContext {
  userId?: string;
  accessToken?: string;
  refreshToken?: string;
  tokenExpiry?: Date;
}


class GoogleService {
  private isGoogleOAuthConfigured(): boolean {
    return Boolean(
      process.env.GOOGLE_CLIENT_ID &&
        process.env.GOOGLE_CLIENT_ID !== 'mock_client_id' &&
        process.env.GOOGLE_CLIENT_SECRET &&
        process.env.GOOGLE_CLIENT_SECRET !== 'mock_client_secret'
    );
  }

  private isMockMode(auth?: GoogleAuthContext): boolean {
    if (!this.isGoogleOAuthConfigured()) {
      return true;
    }

    return Boolean(auth?.accessToken === 'mock_access_token');
  }

  private isTokenExpired(tokenExpiry?: Date): boolean {
    if (!tokenExpiry) {
      return false;
    }

    return tokenExpiry.getTime() <= Date.now() + 60 * 1000;
  }

  private async persistTokens(
    userId: string | undefined,
    tokenData: {
      accessToken: string;
      tokenExpiry?: Date;
      refreshToken?: string;
      scope?: string[];
    }
  ) {
    if (!userId) {
      return;
    }

    const updatePayload: Record<string, unknown> = {
      googleAccessToken: tokenData.accessToken,
    };

    if (tokenData.tokenExpiry) {
      updatePayload.googleTokenExpiry = tokenData.tokenExpiry;
    }

    if (tokenData.refreshToken) {
      updatePayload.googleRefreshToken = tokenData.refreshToken;
    }

    if (tokenData.scope?.length) {
      updatePayload.googleTokenScope = tokenData.scope;
    }

    await User.findByIdAndUpdate(userId, updatePayload);
  }

  private async refreshAccessToken(auth: GoogleAuthContext): Promise<string> {
    if (!auth.refreshToken) {
      throw new Error('Google authorization expired. Please sign in with Google again.');
    }

    if (!this.isGoogleOAuthConfigured()) {
      throw new Error('Google OAuth is not configured on the server.');
    }

    try {
      const body = new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        refresh_token: auth.refreshToken,
        grant_type: 'refresh_token',
      });

      const response = await axios.post('https://oauth2.googleapis.com/token', body.toString(), {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });

      const refreshedAccessToken = response.data.access_token as string;
      const refreshedExpiry = response.data.expires_in
        ? new Date(Date.now() + response.data.expires_in * 1000)
        : undefined;
      const refreshedScope = typeof response.data.scope === 'string'
        ? response.data.scope.split(' ').filter(Boolean)
        : undefined;

      await this.persistTokens(auth.userId, {
        accessToken: refreshedAccessToken,
        tokenExpiry: refreshedExpiry,
        refreshToken: auth.refreshToken,
        scope: refreshedScope,
      });

      return refreshedAccessToken;
    } catch (error: any) {
      console.error('Google Token Refresh Error:', error.response?.data || error.message);
      throw new Error('Failed to refresh Google access token. Please sign in again.');
    }
  }

  private async getAuthorizedAccessToken(auth?: GoogleAuthContext): Promise<string | undefined> {
    console.log('[GOOGLE SERVICE] getAuthorizedAccessToken authContext:', {
      userId: auth?.userId,
      hasAccessToken: !!auth?.accessToken,
      hasRefreshToken: !!auth?.refreshToken,
      tokenExpiry: auth?.tokenExpiry,
      isExpired: auth?.tokenExpiry ? this.isTokenExpired(auth.tokenExpiry) : 'no expiry'
    });

    if (this.isMockMode(auth)) {
      console.log('[GOOGLE SERVICE] getAuthorizedAccessToken is in Mock Mode');
      return undefined;
    }

    if (!auth?.accessToken && !auth?.refreshToken) {
      console.error('[GOOGLE SERVICE] Error: Google account not connected (no access or refresh token)');
      throw new Error('Google account is not connected for this organizer.');
    }

    if (auth.accessToken && !this.isTokenExpired(auth.tokenExpiry)) {
      console.log('[GOOGLE SERVICE] using existing valid accessToken');
      return auth.accessToken;
    }

    console.log('[GOOGLE SERVICE] accessToken expired or not found. Refreshing using refreshToken...');
    return this.refreshAccessToken(auth);
  }

  async createCalendarEvent(
    auth: GoogleAuthContext | undefined,
    data: CalendarEventData
  ): Promise<{ eventId: string; meetLink: string }> {
  //  console.log('[GOOGLE SERVICE] createCalendarEvent input:', { auth, data });
 //   console.log('[GOOGLE SERVICE] isGoogleOAuthConfigured:', this.isGoogleOAuthConfigured());
    // console.log('[GOOGLE SERVICE] isMockMode:', this.isMockMode(auth));

    const accessToken = await this.getAuthorizedAccessToken(auth);
    // console.log('[GOOGLE SERVICE] accessToken resolved:', accessToken ? 'Present (length: ' + accessToken.length + ')' : 'None');

    if (this.isMockMode(auth)) {
      console.log('[MOCK GOOGLE SERVICE] Creating Calendar Event for:', data.title);
      const randomChars = () => Math.random().toString(36).substring(2, 6);
      const mockMeetLink = `https://meet.google.com/${randomChars()}-${randomChars()}-${randomChars()}`;
      const mockEventId = `mock_event_${Math.random().toString(36).substring(2, 15)}`;

      return {
        eventId: mockEventId,
        meetLink: mockMeetLink,
      };
    }

    try {
      console.log('[GOOGLE SERVICE] Making API post to Google Calendar');
      const response = await axios.post(
        'https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1&sendUpdates=all',
        {
          summary: data.title,
          description: data.description || '',
          start: {
            dateTime: data.startDateTime.toISOString(),
            timeZone: 'UTC',
          },
          end: {
            dateTime: data.endDateTime.toISOString(),
            timeZone: 'UTC',
          },
          attendees: data.attendeeEmails.map((email) => ({ email })),
          conferenceData: {
            createRequest: {
              requestId: `req_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
              conferenceSolutionKey: {
                type: 'hangoutsMeet',
              },
            },
          },
        },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const eventId = response.data.id;
      const meetLink =
        response.data.conferenceData?.entryPoints?.find(
          (ep: any) => ep.entryPointType === 'video'
        )?.uri || '';

      console.log('[GOOGLE SERVICE] Successfully created Google Calendar event:', { eventId, meetLink });
      return { eventId, meetLink };
    } catch (error: any) {
      console.error('Google Calendar Create Event Error:', error.response?.data || error.message);
      throw new Error('Failed to create event on Google Calendar.');
    }
  }

  async updateCalendarEvent(
    auth: GoogleAuthContext | undefined,
    eventId: string,
    data: CalendarEventData
  ): Promise<void> {
    const accessToken = await this.getAuthorizedAccessToken(auth);

    if (this.isMockMode(auth) || eventId.startsWith('mock_')) {
      console.log(`[MOCK GOOGLE SERVICE] Updating Event ${eventId} with:`, data.title);
      return;
    }

    try {
      await axios.put(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}?conferenceDataVersion=1&sendUpdates=all`,
        {
          summary: data.title,
          description: data.description || '',
          start: {
            dateTime: data.startDateTime.toISOString(),
            timeZone: 'UTC',
          },
          end: {
            dateTime: data.endDateTime.toISOString(),
            timeZone: 'UTC',
          },
          attendees: data.attendeeEmails.map((email) => ({ email })),
        },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );
    } catch (error: any) {
      console.error('Google Calendar Update Event Error:', error.response?.data || error.message);
      throw new Error('Failed to update event on Google Calendar.');
    }
  }

  async deleteCalendarEvent(
    auth: GoogleAuthContext | undefined,
    eventId: string
  ): Promise<void> {
    const accessToken = await this.getAuthorizedAccessToken(auth);

    if (this.isMockMode(auth) || eventId.startsWith('mock_')) {
      console.log(`[MOCK GOOGLE SERVICE] Deleting Event ${eventId}`);
      return;
    }

    try {
      await axios.delete(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}?sendUpdates=all`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );
    } catch (error: any) {
      console.error('Google Calendar Delete Event Error:', error.response?.data || error.message);
      throw new Error('Failed to delete event from Google Calendar.');
    }
  }
}

export default new GoogleService();
