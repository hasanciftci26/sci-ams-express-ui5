export default class ExternalAPI {
    private static readonly technicalUserApis = new Map<string, string>([
        ["employee-api-readonly", "internal.employeeApiReadonly"],
        ["department-api-readonly", "internal.departmentApiReadonly"]
    ]);

    private static readonly principalPropagationApis = new Map<string, string>([
        ["employee-api-admin", "internal.employeeApiAdmin"],
        ["department-api-admin", "internal.departmentApiAdmin"]
    ]);

    public static mapTechnicalUserApi = (api: string) => {
        return this.technicalUserApis.get(api);
    };

    public static mapPrincipalPropagationApi = (api: string) => {
        return this.principalPropagationApis.get(api);
    };
}