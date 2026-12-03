import { z } from 'zod';
import { createSession, publicUser, registerLocalUser } from '../../../lib/kv';
import { jsonRequestErrorResponse, readJsonLimited } from '../../../lib/request';

const RegisterBody = z.object({
  username: z.string().trim().min(2, '用户名至少需要 2 个字符。').max(32, '用户名最多 32 个字符。').regex(/^[a-zA-Z0-9_\-\u4e00-\u9fa5]+$/, '用户名只能包含字母、数字、下划线、连字符或中文。'),
  password: z.string().min(4, '密码至少需要 4 个字符。').max(128, '密码最多 128 个字符。'),
  name: z.string().trim().max(32, '显示名最多 32 个字符。').optional()
}).strict();

export async function POST(request: Request) {
  try {
    const raw = await readJsonLimited(request, 2048);
    const parsed = RegisterBody.safeParse(raw);
    if (!parsed.success) {
      return Response.json({ error: parsed.error.issues[0]?.message || '请检查输入格式。' }, { status: 400 });
    }
    const result = await registerLocalUser(parsed.data);
    if (!result.ok) {
      return Response.json({ error: result.error }, { status: 409 });
    }
    await createSession(result.user.id);
    return Response.json({ user: publicUser(result.user) }, { status: 201 });
  } catch (error) {
    return jsonRequestErrorResponse(error);
  }
}
