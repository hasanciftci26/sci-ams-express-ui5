import { IdentityServiceSecurityContext, SECURITY_CONTEXT } from "@sap/xssec";
import type { Request } from "express";

export default class JwtTokenUtil {
    public static getEmail(req: Request) {
        const token = (req[SECURITY_CONTEXT] as IdentityServiceSecurityContext).token;

        if (token.subject === token.azp) {
            return "technical-user";
        }

        return token.email;
    }
}