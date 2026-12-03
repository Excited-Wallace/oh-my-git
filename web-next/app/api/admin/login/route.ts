import { z } from 'zod';
import { adminSecretStatus, createAdminSession, verifyAdminCredentials } from '../../../lib/admin';
import { jsonRequestErrorResponse, parseJsonBody } from '../../../lib/request';

const Body = z.object({
  username: z.string().trim().min(1).max(64),
  password: z.string().min(1).max(256)
}).strict();

export async function GET() {
  return Response.json({ secretConfigured: adminSecretStatus().configured });
}

export async function POST(request: Request) {
  try {
    const body = await parseJsonBody(request, Body, 1024);
    if (!(await verifyAdminCredentials(body.username, body.password))) {
      return Response.json({ error: '管理员账号或密码错误。' }, { status: 401 });
    }
    await createAdminSession();
    return Response.json({ ok: true });
  } catch (error) {
    return jsonRequestErrorResponse(error);
  }
}
