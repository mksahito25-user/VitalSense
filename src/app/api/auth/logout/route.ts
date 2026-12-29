import { destroySession, SESSION_COOKIE } from "@/lib/auth";
import { ok, handleError } from "@/lib/api-utils";

export async function POST() {
  try {
    await destroySession();
    const res = ok({ message: "Logged out" });
    res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", expires: new Date(0) });
    return res;
  } catch (err) {
    return handleError(err);
  }
}
