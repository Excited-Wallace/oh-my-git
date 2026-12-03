import { z } from 'zod';
import { authenticateLocalUser, createSession, publicUser } from '../../../lib/kv';
import { jsonRequestErrorResponse, parseJsonBody } from '../../../lib/request';

const LoginBody = z.object({
  username: z.string().trim().min(1, '请输入用户名。').max(32),
  password: z.string().min(1, '请输入密码。').max(128)
}).strict();

export async function POST(request: Request) {
  try {
    const body = await parseJsonBody(request, LoginBody, 2048);
    const user = await authenticateLocalUser(body);
    if (!user) {
      return Response.json({ error: '用户名或密码错误。' }, { status: 401 });
    }
    await createSession(user.id);
    return Response.json({ user: publicUser(user) });
  } catch (error) {
    return jsonRequestErrorResponse(error);
  }
}
