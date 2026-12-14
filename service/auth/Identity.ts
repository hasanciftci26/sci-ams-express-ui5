import xsenv from "@sap/xsenv";
import { IdentityService, IdentityServiceSecurityContext, IdentityServiceToken } from "@sap/xssec";
import type { IdentityServiceJwtPayload } from "@sap/xssec/types/util/Types.js";

export default class Identity {
    private static service?: IdentityService;

    public static getService() {
        if (!this.service) {
            this.service = new IdentityService(xsenv.serviceCredentials({ label: "identity" }));
        }

        return this.service;
    }

    public static getMockedSecurityContext(username: string, api?: string) {
        const mockPayload = username === "technical-user" ? this.getTechnicalUserMockPayload(api as string) : this.getPrincipalPropMockPayload(username, api);
        const mockToken = new IdentityServiceToken(null, { header: {}, payload: mockPayload });
        const mockService = new IdentityService({});
        const mockedSecurityContext = new IdentityServiceSecurityContext(mockService, mockToken, {});

        return mockedSecurityContext;
    }

    private static getTechnicalUserMockPayload(api: string) {
        return {
            app_tid: "default",
            sub: "client_id",
            azp: "client_id",
            sap_id_type: "app",
            ias_apis: [api]
        } as IdentityServiceJwtPayload;
    }

    private static getPrincipalPropMockPayload(username: string, api?: string) {
        return {
            app_tid: "default",
            scim_id: username,
            sub: username,
            email: `${username}@test.local`,
            azp: "client_id",
            sap_id_type: "user",
            ias_apis: api ? [api] : []
        } as IdentityServiceJwtPayload;
    }
}