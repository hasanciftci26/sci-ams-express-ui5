INTERNAL POLICY employeeApiReadonly {
    USE employee.employeeViewer; 
}

INTERNAL POLICY departmentApiReadonly {
    USE department.masterData.departmentMasterDataViewer;
}

INTERNAL POLICY employeeApiAdmin {
    USE employee.employeeAdmin;
}

INTERNAL POLICY departmentApiAdmin {
    USE department.masterData.departmentMasterDataAdmin;
}