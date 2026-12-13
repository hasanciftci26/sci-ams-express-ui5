import { AMS_AUTHORIZATIONS, AuthorizationManagementService, IdentityServiceAuthProvider, PRINCIPAL_PROPAGATION_FLOW, TECHNICAL_USER_FLOW } from "@sap/ams";
import Identity from "./Identity.js";
import type { RequestHandler } from "express";
import { SECURITY_CONTEXT } from "@sap/xssec";
import { readFileSync } from "node:fs";
import ExternalAPI from "./ExternalAPI.js";

export default class Authorization {
    private static ams?: AuthorizationManagementService;
    private static authProvider?: IdentityServiceAuthProvider;
    private static middleware?: ReturnType<IdentityServiceAuthProvider["getMiddleware"]>;

    /**
     * Returns the shared Authorization Management Service instance.
     */
    public static getAMS() {
        if (!this.ams) {
            this.ams = this.createAMS();
        }

        return this.ams;
    }

    /**
     * Returns the AMS middleware provider used to create authorization
     * middleware such as privilege checks and authorization prechecks.
     */
    public static getMiddleware() {
        if (!this.middleware) {
            this.middleware = this.getAuthProvider().getMiddleware();
        }

        return this.middleware;
    }

    /**
     * Returns the Express middleware that resolves the authorizations for
     * the authenticated principal and stores them in req[AMS_AUTHORIZATIONS].
     *
     * During local testing, additional mocked $user attributes are loaded from
     * the test configuration and added to the resolved authorizations as
     * default AMS input.
     */
    public static getAuthorizeMiddleware() {
        const authorize = this.getMiddleware().authorize() as RequestHandler;

        if (process.env["NODE_ENV"] !== "test") {
            return authorize;
        }

        const mockUserInputs = this.getMockUserInputs();

        const middleware: RequestHandler = (req, res, next) => {
            authorize(req, res, error => {
                if (error) {
                    return next(error);
                }

                const username = req[SECURITY_CONTEXT].token.scimId;
                const userInputs = mockUserInputs[username];

                if (userInputs) {
                    const defaultInput = Object.fromEntries(
                        Object.entries(userInputs).map(([variable, value]) => [`$env.$user.${variable}`, value])
                    );

                    req[AMS_AUTHORIZATIONS].withDefaultInput(defaultInput);
                }

                return next();
            });
        };

        return middleware;
    }

    /**
     * Creates the Authorization Management Service using local policies and
     * mock assignments for tests, or the Identity Service in production.
     */
    private static createAMS() {
        let ams: AuthorizationManagementService;

        if (process.env["NODE_ENV"] === "test") {
            ams = AuthorizationManagementService.fromLocalDcn("../ams-policies-deployer/dcn", {
                assignments: "./auth/test/mock-policy-assignments.json"
            });
        } else {
            ams = AuthorizationManagementService.fromIdentityService(Identity.getService());
        }

        this.registerErrorHandler(ams);
        return ams;
    }

    /**
     * Loads the mocked AMS $user attributes used during local testing.
     */
    private static getMockUserInputs() {
        const content = readFileSync("./auth/test/mock-user-inputs.json", "utf-8");
        return JSON.parse(content) as Record<string, Record<string, string>>;
    }

    /**
     * Returns the shared authentication provider that connects the
     * authenticated Identity Service principal with AMS.
     */
    private static getAuthProvider() {
        if (!this.authProvider) {
            this.authProvider = new IdentityServiceAuthProvider(this.getAMS())
                .withApiMapper(ExternalAPI.mapTechnicalUserApi, TECHNICAL_USER_FLOW)
                .withApiMapper(ExternalAPI.mapPrincipalPropagationApi, PRINCIPAL_PROPAGATION_FLOW);
        }

        return this.authProvider;
    }

    /**
     * Registers a handler for errors occurring while AMS loads or refreshes
     * its authorization bundle.
     */
    private static registerErrorHandler(ams: AuthorizationManagementService) {
        ams.on("error", event => {
            if (event.type !== "bundleRefreshError") {
                return;
            }

            if (ams.isReady()) {
                console.warn("AMS bundle refresh error:", event.error);
            } else {
                console.error("AMS initial bundle fetch error:", event.error);
            }
        });
    }
}