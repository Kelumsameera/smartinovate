/**
 * Solution pages: packaged answers to common business problems.
 * These describe capabilities, not past client results.
 */
export const solutions = [
  {
    slug: "erp-pos-systems",
    title: "ERP and POS Systems",
    icon: "boxes",
    summary:
      "Sales, inventory, purchasing and reporting connected in one system — for retail, wholesale and multi-branch businesses.",
    problem:
      "When billing, stock and accounts live in separate tools, staff re-enter the same data, stock counts drift and managers wait days for reports.",
    approach:
      "We configure or build an ERP/POS system around your products, branches and approval rules, then migrate your existing data and train your team.",
    modules: [
      { title: "Point of sale", text: "Fast billing with barcode support, receipts, discounts and multiple payment types." },
      { title: "Inventory", text: "Stock levels per location, transfers, re-order alerts and batch tracking." },
      { title: "Purchasing", text: "Purchase orders, supplier records and goods-received notes." },
      { title: "Customers", text: "Customer records, credit sales and outstanding balances." },
      { title: "Reports", text: "Daily sales, profit, stock valuation and branch comparison." },
      { title: "Users and roles", text: "Cashier, manager and administrator permissions with an audit trail." },
    ],
    audience: ["Retail shops", "Wholesale and distribution", "Hardware and spare-parts stores", "Multi-branch businesses"],
    keywords: ["ERP system Sri Lanka", "POS system Sri Lanka", "inventory management software Sri Lanka"],
  },
  {
    slug: "learning-management-systems",
    title: "Learning Management Systems",
    icon: "graduation",
    summary:
      "Online learning platforms for institutes, tutors and corporate training — courses, students, payments and progress in one place.",
    problem:
      "Running classes through messaging groups and shared drives makes it hard to control access, track attendance and collect fees.",
    approach:
      "We build an LMS around how you teach: course structure, enrolment rules, payment method and the reports your teachers need.",
    modules: [
      { title: "Courses and lessons", text: "Video, documents and structured lesson paths." },
      { title: "Student enrolment", text: "Registration, approvals and access by batch or subscription." },
      { title: "Assessments", text: "Quizzes, assignments and marking." },
      { title: "Payments", text: "Online fee payment and payment-status tracking." },
      { title: "Progress tracking", text: "Completion and performance reports for teachers and administrators." },
      { title: "Mobile-friendly access", text: "Students learn comfortably from their phones." },
    ],
    audience: ["Tuition institutes", "Private tutors", "Training centres", "Corporate learning teams"],
    keywords: ["LMS development Sri Lanka", "learning management system Sri Lanka", "online class platform"],
  },
  {
    slug: "industrial-iot-monitoring",
    title: "Industrial IoT Monitoring",
    icon: "activity",
    summary:
      "Live machine and environment data from the shop floor, with dashboards and alerts for maintenance and production teams.",
    problem:
      "Without live data, problems are discovered only after a machine stops or a batch is spoiled, and production reports depend on manual logs.",
    approach:
      "We connect sensors and existing controllers to a secure data platform, then build dashboards and alert rules around the measurements that matter to you.",
    modules: [
      { title: "Data acquisition", text: "Sensors, PLC and Modbus/MQTT integration." },
      { title: "Live dashboards", text: "Machine status, temperature, energy and production counts." },
      { title: "Alerts", text: "Threshold and fault alerts by SMS, email or app notification." },
      { title: "History and trends", text: "Stored data for analysis and reporting." },
      { title: "Maintenance link", text: "Turn alarms into maintenance work orders." },
      { title: "Secure access", text: "Role-based access from the office or on mobile." },
    ],
    audience: ["Manufacturing plants", "Cold storage and warehouses", "Utilities and energy users", "Facility managers"],
    keywords: ["industrial IoT Sri Lanka", "machine monitoring system", "IoT dashboard Sri Lanka"],
  },
  {
    slug: "enterprise-business-solutions",
    title: "Enterprise Business Solutions",
    icon: "building",
    summary:
      "Custom systems for operations that generic software does not handle well — gate passes, warehouses, maintenance and approvals.",
    problem:
      "Many operational processes still rely on paper forms, registers and phone calls, which makes them slow to approve and hard to audit.",
    approach:
      "We map each process with the people who run it, then build a secure web system with the right approval steps, records and reports.",
    modules: [
      { title: "Gate pass management", text: "Visitor, vehicle and material movement with approvals." },
      { title: "Warehouse management", text: "Engineering stores, issues, returns and stock levels." },
      { title: "Maintenance (CMMS)", text: "Assets, preventive schedules and work orders." },
      { title: "Approval workflows", text: "Multi-level approvals with notifications and history." },
      { title: "Reporting", text: "Operational reports and exports for management." },
      { title: "Integration", text: "Connect with existing HR, ERP or access-control systems." },
    ],
    audience: ["Factories and industrial sites", "Large offices and campuses", "Engineering departments", "Logistics operations"],
    keywords: ["enterprise software Sri Lanka", "gate pass system", "CMMS Sri Lanka", "warehouse management system Sri Lanka"],
  },
];

export function getSolution(slug) {
  return solutions.find((s) => s.slug === slug);
}
