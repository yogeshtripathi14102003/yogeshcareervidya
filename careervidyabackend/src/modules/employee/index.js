import router from "./employee.routes.js";

export { employeeService } from "./employee.service.js";
export default { name: "employee", basePath: "/api/v1/employees", router };
