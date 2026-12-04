import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { ALLOWED_ENV_KEYS_BY_PROVIDER } from '@/lib/integrationSecurity';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  return NextResponse.json({
    data: {
      providers: Object.entries(ALLOWED_ENV_KEYS_BY_PROVIDER).map(([providerKey, allowedEnvKeys]) => ({
        providerKey,
        allowedEnvKeys,
      })),
      integrationTypes: ['api', 'mcp', 'oauth', 'external_redirect'],
      authMethods: ['none', 'api_key', 'bearer', 'oauth2', 'env_ref', 'custom_header'],
      categories: [
        'ai_provider',
        'campaign_platform',
        'affiliate_network',
        'media_gen',
        'external_api',
        'mcp_server',
        'other',
      ],
    },
  });
}
