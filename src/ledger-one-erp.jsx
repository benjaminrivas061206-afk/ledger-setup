import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from "recharts";

/* ============================================================
   LEDGER ONE — ERP Contable Multisucursal v3.0
   Basado en estructura real: PACA LOCA S.A.
   Partida doble · Catálogo de cuentas · 7 sucursales
============================================================ */

// ─── DESIGN TOKENS ──────────────────────────────────────────
const T = {
  navy:"#060B18", surface:"#0C1426", card:"#111D32", cardHov:"#162039",
  border:"#1A2A47", border2:"#243756",
  accent:"#4F7AFF", accentH:"#6B91FF", accentS:"#162047",
  green:"#00E5A0", greenS:"#003328",
  red:"#FF4D6A", redS:"#380A14",
  amber:"#FFB830", amberS:"#382600",
  purple:"#A855F7", purpleS:"#250D3D",
  cyan:"#06B6D4", cyanS:"#0A2A33",
  t1:"#EDF2FF", t2:"#8899CC", t3:"#4A5A80", t4:"#2A3A60",
};

const fmt   = (n, cur = "C$") => `${cur} ${Number(n || 0).toLocaleString("es-NI", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtK  = (n, cur = "C$") => Math.abs(n) >= 1000 ? `${cur} ${(n / 1000).toFixed(1)}k` : fmt(n, cur);
const fmt0  = (n, cur = "C$") => `${cur} ${Number(n || 0).toLocaleString("es-NI", { maximumFractionDigits: 0 })}`;
const pct   = (a, b) => b ? ((a / b) * 100).toFixed(1) : "0.0";
const genId = () => Math.random().toString(36).slice(2, 9);
const todayISO = () => new Date().toISOString().split("T")[0];
const TODAY = todayISO();
const TC_DEFAULT = 36.6243;

// ─── SUCURSALES (PACA LOCA S.A.) ────────────────────────────
const BRANCHES = [
  { id: "bolonia", code: "H", name: "Bolonia",         city: "Managua", isMain: true  },
  { id: "ciudadj", code: "A", name: "Ciudad Jardín",   city: "Managua", isMain: false },
  { id: "huembes", code: "B", name: "Roberto Huembes", city: "Managua", isMain: false },
  { id: "lindav",  code: "C", name: "Linda Vista",     city: "Managua", isMain: false },
  { id: "esteli",  code: "D", name: "Estelí",          city: "Estelí",  isMain: false },
  { id: "rex",     code: "E", name: "Cine Rex",        city: "Managua", isMain: false },
  { id: "ivanm",   code: "F", name: "Iván Montenegro", city: "Managua", isMain: false },
];

// ─── CATÁLOGO DE CUENTAS ─────────────────────────────────────
const ADMIN_EXP = ["Sueldos y Salarios","Vacaciones","Aguinaldo","Indemnizacion","Inss Patronal","Inss Laboral","Inatec",
  "Transporte","Telefonia Celular","Propaganda / Publicidad","Arrendamiento","Mantenimiento de Edificio",
  "Internet","Impuestos Municipales","Combustible y Lubricante","Servicios Profesionales","Material de Limpieza",
  "Papeleria y Utiles de Oficina","Energia Electrica","Agua Potable","Multas y Recargos","Uniformes y Equipos de Proteccion",
  "Licencias y Matriculas","Depreciacion de Activos","Alojamiento de Sistema en la Nube","Seguro de Vehiculo","Refrigerios"];
const VENTA_EXP = ["Sueldos y Salarios","Comisiones por Venta","Publicidad y Mercadeo","Combustible y Lubricante","Transporte",
  "Telefonia Celular","Mantenimiento de Vehiculo","Viaticos de Alimentacion","Empaques y Embalajes"];
const FIN_EXP = ["Comisiones Bancarias","Cargos Administrativos","Retenciones Bancarias","Intereses Bancarios","Cargos por Mora","Tarjetas de Credito"];

const CHART_OF_ACCOUNTS = [
  { code:"1", name:"ACTIVOS", level:0, type:"header", nature:null },
  { code:"11", name:"ACTIVOS CIRCULANTES", level:0, type:"header", nature:null, parent:"1" },
  { code:"1101", name:"Caja General", level:1, type:"group", nature:"D", parent:"11" },
  { code:"1101-001", name:"Fondo Fijo Caja Chica", level:2, type:"detail", nature:"D", parent:"1101" },
  { code:"1101-003", name:"Fondo por Depositar", level:2, type:"detail", nature:"D", parent:"1101" },
  { code:"1102", name:"Banco Moneda Nacional", level:1, type:"group", nature:"D", parent:"11" },
  { code:"1102-001", name:"BAC CORDOBA Cta#357-592-864", level:2, type:"detail", nature:"D", parent:"1102" },
  { code:"1102-002", name:"LAFISE CORDOBA Cta#710-204-984", level:2, type:"detail", nature:"D", parent:"1102" },
  { code:"1102-003", name:"LAFISE CORDOBA Cta#106-008-154", level:2, type:"detail", nature:"D", parent:"1102" },
  { code:"1102-004", name:"BANPRO CORDOBA Cta#100106-00000-652", level:2, type:"detail", nature:"D", parent:"1102" },
  { code:"1103", name:"Bancos Moneda Extranjera", level:1, type:"group", nature:"D", parent:"11" },
  { code:"1103-001", name:"BAC DOLARES Cta#357-593-169", level:2, type:"detail", nature:"D", parent:"1103" },
  { code:"1103-002", name:"LAFISE DOLARES Cta#711-204-984", level:2, type:"detail", nature:"D", parent:"1103" },
  { code:"1104", name:"Cuentas por Cobrar", level:1, type:"group", nature:"D", parent:"11" },
  { code:"1104-001", name:"Cliente Local", level:2, type:"detail", nature:"D", parent:"1104" },
  { code:"1104-002", name:"Cliente Extranjero", level:2, type:"detail", nature:"D", parent:"1104" },
  { code:"1104-003", name:"Empleado", level:2, type:"detail", nature:"D", parent:"1104" },
  { code:"1105", name:"Inventarios", level:1, type:"group", nature:"D", parent:"11" },
  { code:"1105-001", name:"INVENTARIO BODEGA BOLONIA", level:2, type:"detail", nature:"D", parent:"1105", branch:"bolonia" },
  { code:"1105-002", name:"TIENDA CIUDAD JARDIN", level:2, type:"detail", nature:"D", parent:"1105", branch:"ciudadj" },
  { code:"1105-003", name:"TIENDA ROBERTO HUEMBES", level:2, type:"detail", nature:"D", parent:"1105", branch:"huembes" },
  { code:"1105-004", name:"TIENDA LINDA VISTA", level:2, type:"detail", nature:"D", parent:"1105", branch:"lindav" },
  { code:"1105-005", name:"TIENDA CINE REX", level:2, type:"detail", nature:"D", parent:"1105", branch:"rex" },
  { code:"1105-006", name:"TIENDA IVAN MONTENEGRO", level:2, type:"detail", nature:"D", parent:"1105", branch:"ivanm" },
  { code:"1105-007", name:"TIENDA ESTELI", level:2, type:"detail", nature:"D", parent:"1105", branch:"esteli" },
  { code:"1106", name:"Impuestos Pagados Anticipado", level:1, type:"detail", nature:"D", parent:"11" },
  { code:"1107", name:"Anticipo a Justificar", level:1, type:"detail", nature:"D", parent:"11" },
  { code:"1108", name:"Anticipo a Proveedores", level:1, type:"detail", nature:"D", parent:"11" },
  { code:"1109", name:"Depósitos en Garantía", level:1, type:"detail", nature:"D", parent:"11" },
  { code:"1201", name:"Activo Fijo", level:1, type:"group", nature:"D", parent:"1" },
  { code:"1201-001", name:"Edificios", level:2, type:"detail", nature:"D", parent:"1201" },
  { code:"1201-002", name:"Terrenos", level:2, type:"detail", nature:"D", parent:"1201" },
  { code:"1201-003", name:"Equipos Rodantes", level:2, type:"detail", nature:"D", parent:"1201" },
  { code:"1201-004", name:"Mobiliarios y Equipo de Oficinas", level:2, type:"detail", nature:"D", parent:"1201" },
  { code:"1201-005", name:"Maquinaria y Herramientas", level:2, type:"detail", nature:"D", parent:"1201" },
  { code:"1301", name:"Depreciación Acumulada", level:1, type:"detail", nature:"H", parent:"1" },
  { code:"1401", name:"Gastos de Instalación", level:1, type:"detail", nature:"D", parent:"1" },
  { code:"2", name:"PASIVOS", level:0, type:"header", nature:null },
  { code:"2101", name:"Proveedores", level:1, type:"detail", nature:"H", parent:"2" },
  { code:"2102", name:"Retenciones por Pagar", level:1, type:"group", nature:"H", parent:"2" },
  { code:"2102-001", name:"Retenciones S/Compras 2%", level:2, type:"detail", nature:"H", parent:"2102" },
  { code:"2102-002", name:"Ret. Servicios Profesionales 10%", level:2, type:"detail", nature:"H", parent:"2102" },
  { code:"2102-003", name:"Ret. Alquiler o Renta 15%", level:2, type:"detail", nature:"H", parent:"2102" },
  { code:"2102-004", name:"IR Asalariado", level:2, type:"detail", nature:"H", parent:"2102" },
  { code:"2103", name:"Gastos Acumulados por Pagar", level:1, type:"group", nature:"H", parent:"2" },
  { code:"2103-001", name:"Sueldos y Salarios", level:2, type:"detail", nature:"H", parent:"2103" },
  { code:"2103-005", name:"INSS Patronal", level:2, type:"detail", nature:"H", parent:"2103" },
  { code:"2103-006", name:"INSS Laboral", level:2, type:"detail", nature:"H", parent:"2103" },
  { code:"2103-007", name:"INATEC", level:2, type:"detail", nature:"H", parent:"2103" },
  { code:"2104", name:"Cuenta por Pagar a Socios", level:1, type:"detail", nature:"H", parent:"2" },
  { code:"2201", name:"Otras Cuentas por Pagar", level:1, type:"group", nature:"H", parent:"2" },
  { code:"2201-001", name:"Préstamos por Pagar CP", level:2, type:"detail", nature:"H", parent:"2201" },
  { code:"2201-002", name:"Préstamos por Pagar LP", level:2, type:"detail", nature:"H", parent:"2201" },
  { code:"2201-004", name:"Dirección General de Ingresos (DGI)", level:2, type:"detail", nature:"H", parent:"2201" },
  { code:"3", name:"CAPITAL CONTABLE", level:0, type:"header", nature:null },
  { code:"3101", name:"Capital Social", level:1, type:"detail", nature:"H", parent:"3" },
  { code:"3102", name:"Aportaciones de Socios", level:1, type:"detail", nature:"H", parent:"3" },
  { code:"3103", name:"Utilidad/Pérdida Acumulada", level:1, type:"detail", nature:"H", parent:"3" },
  { code:"4", name:"INGRESOS", level:0, type:"header", nature:null },
  { code:"4101", name:"Ventas", level:1, type:"group", nature:"H", parent:"4" },
  { code:"4101-001", name:"A CIUDAD JARDIN", level:2, type:"detail", nature:"H", parent:"4101", branch:"ciudadj" },
  { code:"4101-002", name:"B HUEMBES", level:2, type:"detail", nature:"H", parent:"4101", branch:"huembes" },
  { code:"4101-003", name:"C LINDA VISTA", level:2, type:"detail", nature:"H", parent:"4101", branch:"lindav" },
  { code:"4101-004", name:"D ESTELI", level:2, type:"detail", nature:"H", parent:"4101", branch:"esteli" },
  { code:"4101-005", name:"E CINE REX", level:2, type:"detail", nature:"H", parent:"4101", branch:"rex" },
  { code:"4101-006", name:"F IVAN MONTENEGRO", level:2, type:"detail", nature:"H", parent:"4101", branch:"ivanm" },
  { code:"4101-007", name:"H BOLONIA", level:2, type:"detail", nature:"H", parent:"4101", branch:"bolonia" },
  { code:"4102", name:"Otros Ingresos", level:1, type:"group", nature:"H", parent:"4" },
  { code:"4102-001", name:"Sobrante de Inventario", level:2, type:"detail", nature:"H", parent:"4102" },
  { code:"4102-004", name:"Diferencial Cambiario (Ingreso)", level:2, type:"detail", nature:"H", parent:"4102" },
  { code:"5", name:"COSTOS", level:0, type:"header", nature:null },
  { code:"5101", name:"Costo de Ventas", level:1, type:"group", nature:"D", parent:"5" },
  { code:"5101-001", name:"Costo Sobre Ventas", level:2, type:"detail", nature:"D", parent:"5101" },
  { code:"6", name:"GASTOS", level:0, type:"header", nature:null },
  { code:"6101", name:"Gastos de Administración", level:1, type:"group", nature:"D", parent:"6" },
  ...ADMIN_EXP.map((name,i)=>({ code:`6101-${String(i+1).padStart(3,"0")}`, name, level:2, type:"detail", nature:"D", parent:"6101" })),
  { code:"6102", name:"Gastos de Venta", level:1, type:"group", nature:"D", parent:"6" },
  ...VENTA_EXP.map((name,i)=>({ code:`6102-${String(i+1).padStart(3,"0")}`, name, level:2, type:"detail", nature:"D", parent:"6102" })),
  { code:"6103", name:"Gastos Financieros", level:1, type:"group", nature:"D", parent:"6" },
  ...FIN_EXP.map((name,i)=>({ code:`6103-${String(i+1).padStart(3,"0")}`, name, level:2, type:"detail", nature:"D", parent:"6103" })),
  { code:"6104", name:"Otros Ingresos/Egresos", level:1, type:"detail", nature:"D", parent:"6" },
  { code:"6105", name:"Diferencial Cambiario", level:1, type:"detail", nature:"D", parent:"6" },
];
const POSTABLE_ACCOUNTS = CHART_OF_ACCOUNTS.filter(a => a.type === "detail");
function accLabel(code) { const a = CHART_OF_ACCOUNTS.find(x => x.code === code); return a ? `${a.code} — ${a.name}` : code; }
function accNature(code) { const a = CHART_OF_ACCOUNTS.find(x => x.code === code); return a?.nature || "D"; }

// ─── DATOS SEMILLA: PRODUCTOS, CLIENTES, PROVEEDORES ────────
const PRODUCT_CATS = ["Ropa Dama","Ropa Caballero","Ropa Niños","Calzado","Accesorios","Bisutería","Hogar","Otros"];
const PAYMENT_METHODS = ["Efectivo","Tarjeta","Transferencia","Cheque","Crédito"];

const INIT_PRODUCTS = [
  { id:1, name:"Blusa Casual Dama", sku:"BL-001", cost:180, price:380, category:"Ropa Dama", stockByBranch:{bolonia:42,ciudadj:18,huembes:25,lindav:10,esteli:8,rex:15,ivanm:12}, sold:312, minStock:10 },
  { id:2, name:"Pantalón Jeans Caballero", sku:"PJ-002", cost:320, price:650, category:"Ropa Caballero", stockByBranch:{bolonia:30,ciudadj:14,huembes:20,lindav:6,esteli:5,rex:11,ivanm:9}, sold:198, minStock:8 },
  { id:3, name:"Tenis Deportivo Unisex", sku:"TN-003", cost:450, price:890, category:"Calzado", stockByBranch:{bolonia:25,ciudadj:9,huembes:13,lindav:4,esteli:3,rex:7,ivanm:6}, sold:145, minStock:6 },
  { id:4, name:"Vestido Casual", sku:"VS-004", cost:280, price:590, category:"Ropa Dama", stockByBranch:{bolonia:5,ciudadj:2,huembes:4,lindav:1,esteli:0,rex:3,ivanm:2}, sold:267, minStock:8 },
  { id:5, name:"Camisa Formal Caballero", sku:"CM-005", cost:220, price:480, category:"Ropa Caballero", stockByBranch:{bolonia:38,ciudadj:16,huembes:22,lindav:9,esteli:7,rex:13,ivanm:10}, sold:176, minStock:10 },
  { id:6, name:"Conjunto Niño Verano", sku:"CN-006", cost:150, price:320, category:"Ropa Niños", stockByBranch:{bolonia:20,ciudadj:8,huembes:11,lindav:3,esteli:2,rex:6,ivanm:5}, sold:89, minStock:6 },
  { id:7, name:"Sandalias Dama", sku:"SD-007", cost:130, price:290, category:"Calzado", stockByBranch:{bolonia:0,ciudadj:3,huembes:5,lindav:1,esteli:0,rex:2,ivanm:1}, sold:203, minStock:8 },
  { id:8, name:"Cartera de Mano", sku:"CT-008", cost:200, price:420, category:"Accesorios", stockByBranch:{bolonia:15,ciudadj:6,huembes:8,lindav:2,esteli:1,rex:4,ivanm:3}, sold:124, minStock:5 },
  { id:9, name:"Cinturón de Cuero", sku:"CB-009", cost:90, price:210, category:"Accesorios", stockByBranch:{bolonia:48,ciudadj:20,huembes:28,lindav:12,esteli:9,rex:17,ivanm:14}, sold:156, minStock:12 },
  { id:10,name:"Aretes Bisutería Fina", sku:"AR-010", cost:35, price:95, category:"Bisutería", stockByBranch:{bolonia:60,ciudadj:25,huembes:35,lindav:15,esteli:11,rex:20,ivanm:16}, sold:340, minStock:20 },
];

const INIT_CLIENTS = [
  { id:1, name:"Imran Allarakhia Rahim",  phone:"8888-1001", email:"", branch:"bolonia",  totalBought:1271841.23, pending:1271841.23, type:"Socio/Crédito",  visits:3 },
  { id:2, name:"Cliente Mostrador A",      phone:"",          email:"", branch:"ciudadj", totalBought:317524.25,  pending:0,           type:"Contado",         visits:1 },
  { id:3, name:"Cliente Mostrador B",      phone:"",          email:"", branch:"huembes",  totalBought:234348.62,  pending:0,           type:"Contado",         visits:1 },
  { id:4, name:"Cliente Mostrador H",      phone:"",          email:"", branch:"bolonia",  totalBought:2763473.36, pending:0,           type:"Contado",         visits:5 },
];

const INIT_SUPPLIERS = [
  { id:1, name:"D.C.S. Nicaragua", phone:"2255-1100", category:"Mercadería", totalBought:850000, pending:0, code:"2101-001" },
  { id:2, name:"Multiservicios Comerciales MB", phone:"2266-2200", category:"Mercadería", totalBought:420000, pending:65000, code:"2101-002" },
  { id:3, name:"Comercio Mundial Nica, S.A.", phone:"2277-3300", category:"Importación", totalBought:1200000, pending:180000, code:"2101-003" },
  { id:4, name:"Ike Internacional INC", phone:"+1-305-555-0199", category:"Importación", totalBought:980000, pending:0, code:"2101-004" },
  { id:5, name:"Nicco, S.A.", phone:"2288-4400", category:"Servicios", totalBought:230000, pending:35000, code:"2101-005" },
];

const MONTHLY_DATA = [
  { month:"Ene", ventas:3520000, costos:1830000, gastos:2050000 },
  { month:"Feb", ventas:3890000, costos:1980000, gastos:2150000 },
  { month:"Mar", ventas:4120000, costos:2050000, gastos:2280000 },
  { month:"Abr", ventas:3893793.57, costos:2336276.14, gastos:2292382.39 },
  { month:"May", ventas:4250000, costos:2410000, gastos:2350000 },
];

// ─── ASIENTOS CONTABLES SEMILLA (partida doble real) ────────
function buildInitialJournal() {
  const entries = [];
  let n = 1;
  const push = (date, ref, desc, lines, branch) => {
    entries.push({ id: genId(), num: `CD-${String(n++).padStart(3,"0")}`, date, ref, desc, branch, lines, posted: true });
  };

  // Asiento de apertura: saldos iniciales de Balance General (bancos, inventario, activo fijo, capital social)
  push("2026-04-01", "CD No.00", "Asiento de apertura — Saldos iniciales de Balance General",
    [
      { account: "1102-001", debit: 1000000,   credit: 0 },
      { account: "1102-002", debit: 1600000,   credit: 0 },
      { account: "1103-001", debit: 200000,    credit: 0 },
      { account: "1105-001", debit: 1500000,   credit: 0 },
      { account: "1105-002", debit: 350000,    credit: 0 },
      { account: "1105-003", debit: 280000,    credit: 0 },
      { account: "1105-004", debit: 180000,    credit: 0 },
      { account: "1105-005", debit: 220000,    credit: 0 },
      { account: "1105-006", debit: 190000,    credit: 0 },
      { account: "1105-007", debit: 206276.14, credit: 0 },
      { account: "1201-001", debit: 2500000,   credit: 0 },
      { account: "1201-004", debit: 450000,    credit: 0 },
      { account: "3101",     debit: 0, credit: 8676276.14 },
    ], "bolonia");

  // Ventas de abril por sucursal (reflejando el CD No.01 real)
  const aprilSales = [
    { branch:"ciudadj", acc:"4101-001", amt:317524.25 },
    { branch:"huembes", acc:"4101-002", amt:234348.62 },
    { branch:"lindav",  acc:"4101-003", amt:0 },
    { branch:"esteli",  acc:"4101-004", amt:176052.56 },
    { branch:"rex",     acc:"4101-005", amt:177544.18 },
    { branch:"ivanm",   acc:"4101-006", amt:224850.60 },
    { branch:"bolonia", acc:"4101-007", amt:2763473.36 },
  ];
  const totalApril = aprilSales.reduce((a,s)=>a+s.amt,0);
  push("2026-04-30", "CD No.01", "Registrando ingresos por ventas correspondiente al mes Abril-2026",
    [
      { account: "1101-003", debit: totalApril, credit: 0 },
      ...aprilSales.map(s => ({ account: s.acc, debit: 0, credit: s.amt })),
    ], "bolonia");

  push("2026-04-30", "CD No.03", "Registrando depósitos del mes Abril del 2026",
    [
      { account: "1102-001", debit: 1429047.73, credit: 0 },
      { account: "1102-004", debit: 648965.60,  credit: 0 },
      { account: "1103-001", debit: 648965.60,  credit: 0 },
      { account: "1103-002", debit: 648965.60,  credit: 0 },
      { account: "1101-003", debit: 0, credit: 3375944.53 },
    ], "bolonia");

  push("2026-04-30", "CD No.12", "Pago de planilla — Transferencia LAFISE Córdobas Cta # 710-204-984",
    [
      { account: "6101-001", debit: 1552607.01, credit: 0 },
      { account: "1102-002", debit: 0, credit: 1552607.01 },
    ], "bolonia");

  push("2026-04-30", "CD No.20", "Registrando gastos de administración del mes",
    [
      { account: "6101-001", debit: 1850000, credit: 0 },  // Sueldos y Salarios
      { account: "6101-005", debit: 222000,  credit: 0 },  // Inss Patronal
      { account: "6101-019", debit: 95000,   credit: 0 },  // Energia Electrica
      { account: "6101-013", debit: 18000,   credit: 0 },  // Internet
      { account: "1102-001", debit: 0, credit: 2185000 },
    ], "bolonia");

  push("2026-04-30", "CD No.21", "Registrando costo de ventas del mes Abril",
    [
      { account: "5101-001", debit: 2336276.14, credit: 0 },
      { account: "1105-001", debit: 0, credit: 1500000 },
      { account: "1105-002", debit: 0, credit: 350000 },
      { account: "1105-003", debit: 0, credit: 280000 },
      { account: "1105-007", debit: 0, credit: 206276.14 },
    ], "bolonia");

  push("2026-04-29", "CD No.18", "Compra de mercadería a crédito — D.C.S. Nicaragua",
    [
      { account: "1105-001", debit: 450000, credit: 0 },
      { account: "2101", debit: 0, credit: 450000 },
    ], "bolonia");

  push("2026-04-15", "CD No.10", "Pago parcial a proveedor Comercio Mundial Nica",
    [
      { account: "2101", debit: 150000, credit: 0 },
      { account: "1102-001", debit: 0, credit: 150000 },
    ], "bolonia");

  push("2026-04-10", "CD No.07", "Comisiones bancarias del mes",
    [
      { account: "6103-001", debit: 8500, credit: 0 },
      { account: "1102-001", debit: 0, credit: 8500 },
    ], "bolonia");

  return entries;
}

// ─── GLOBAL CSS ───────────────────────────────────────────────
const GLOBAL_CSS = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { height:100%; font-family:'Inter',-apple-system,sans-serif; background:${T.navy}; color:${T.t1};
    -webkit-font-smoothing:antialiased; overflow-x:hidden; }
  ::-webkit-scrollbar { width:4px; height:4px; }
  ::-webkit-scrollbar-track { background:${T.navy}; }
  ::-webkit-scrollbar-thumb { background:${T.border2}; border-radius:4px; }
  input, select, textarea, button { font-family:inherit; }
  button { cursor:pointer; border:none; background:none; }
  table { font-family:inherit; }
  @keyframes slideUp { from{transform:translateY(16px);opacity:0} to{transform:translateY(0);opacity:1} }
  @keyframes fadeIn  { from{opacity:0} to{opacity:1} }
  @keyframes spin    { to{transform:rotate(360deg)} }
  .slide-up { animation:slideUp .22s ease forwards; }
  .fade-in  { animation:fadeIn .18s ease forwards; }
  @media(max-width:768px){ .hide-mobile{display:none!important} .main-content{margin-left:0!important; padding-bottom:70px!important} }
  @media(min-width:769px){ .mobile-nav{display:none!important} }
`;

function Css({ children }) { return <style dangerouslySetInnerHTML={{ __html: children }} />; }

function Avatar({ name, size = 36, gradient = `linear-gradient(135deg, ${T.accent}, ${T.green})` }) {
  return (
    <div style={{ width:size, height:size, borderRadius:"50%", background:gradient, display:"flex",
      alignItems:"center", justifyContent:"center", fontSize:size*0.38, fontWeight:700, color:T.navy, flexShrink:0 }}>
      {(name || "?")[0].toUpperCase()}
    </div>
  );
}

function Pill({ children, variant = "blue" }) {
  const map = { blue:[T.accent,T.accentS], green:[T.green,T.greenS], red:[T.red,T.redS],
    amber:[T.amber,T.amberS], purple:[T.purple,T.purpleS], cyan:[T.cyan,T.cyanS], gray:[T.t2,T.card] };
  const [c, bg] = map[variant] || map.blue;
  return <span style={{ display:"inline-flex", alignItems:"center", gap:4, padding:"3px 10px", borderRadius:99,
    fontSize:11, fontWeight:600, background:bg, color:c, whiteSpace:"nowrap" }}>{children}</span>;
}

function Btn({ children, onClick, variant = "primary", size = "md", full, disabled, style: sx }) {
  const base = { display:"inline-flex", alignItems:"center", gap:7, fontWeight:600, borderRadius:10,
    transition:"all .15s", cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1,
    ...(size === "sm" ? { padding:"7px 14px", fontSize:12 } : size === "lg" ? { padding:"14px 28px", fontSize:15 } : { padding:"10px 18px", fontSize:13 }),
    ...(full ? { width:"100%", justifyContent:"center" } : {}) };
  const variants = {
    primary: { background:`linear-gradient(135deg, ${T.accent}, #6B91FF)`, color:"#fff", boxShadow:`0 4px 16px ${T.accent}44` },
    secondary: { background:T.card, color:T.t2, border:`1px solid ${T.border}` },
    danger: { background:T.redS, color:T.red, border:`1px solid ${T.red}44` },
    ghost: { background:"transparent", color:T.t2 },
    success: { background:T.greenS, color:T.green, border:`1px solid ${T.green}44` },
  };
  return <button onClick={disabled ? undefined : onClick} style={{ ...base, ...variants[variant], ...sx }}>{children}</button>;
}

function Card({ children, style: sx }) {
  return <div style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:16, padding:24, marginBottom:20,
    boxShadow:"0 4px 20px rgba(0,0,0,.4)", ...sx }}>{children}</div>;
}

function SectionTitle({ title, action }) {
  return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:18, flexWrap:"wrap", gap:10 }}>
      <h3 style={{ fontSize:14, fontWeight:700, color:T.t1, letterSpacing:"-0.2px" }}>{title}</h3>
      {action}
    </div>
  );
}

function StatCard({ icon, label, value, sub, color = T.accent, trend }) {
  const colorMap = { green:T.green, red:T.red, amber:T.amber, blue:T.accent, purple:T.purple, cyan:T.cyan };
  const c = colorMap[color] || color;
  return (
    <div className="slide-up" style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:16, padding:"20px 22px",
      boxShadow:"0 4px 20px rgba(0,0,0,.4)", position:"relative", overflow:"hidden" }}>
      <div style={{ position:"absolute", top:0, left:0, right:0, height:3, background:`linear-gradient(90deg, ${c}00, ${c}, ${c}00)` }} />
      <div style={{ fontSize:20, marginBottom:8 }}>{icon}</div>
      <div style={{ fontSize:11, fontWeight:600, color:T.t3, textTransform:"uppercase", letterSpacing:"0.8px", marginBottom:6 }}>{label}</div>
      <div style={{ fontSize:23, fontWeight:800, color:c, letterSpacing:"-1px", lineHeight:1 }}>{value}</div>
      {sub && <div style={{ fontSize:11, color:T.t3, marginTop:4 }}>{sub}</div>}
      {trend !== undefined && (
        <div style={{ display:"flex", alignItems:"center", gap:4, marginTop:6 }}>
          <span style={{ fontSize:11, color: trend >= 0 ? T.green : T.red, fontWeight:600 }}>{trend >= 0 ? "▲" : "▼"} {Math.abs(trend)}%</span>
          <span style={{ fontSize:11, color:T.t3 }}>vs mes anterior</span>
        </div>
      )}
    </div>
  );
}

function Modal({ title, children, onClose, wide }) {
  useEffect(() => { const esc = e => e.key === "Escape" && onClose(); document.addEventListener("keydown", esc); return () => document.removeEventListener("keydown", esc); }, [onClose]);
  return (
    <div className="fade-in" style={{ position:"fixed", inset:0, zIndex:1000, background:"rgba(0,0,0,.8)", backdropFilter:"blur(8px)",
      display:"flex", alignItems:"center", justifyContent:"center", padding:20 }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="slide-up" style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:20, width:"100%",
        maxWidth: wide ? 820 : 480, maxHeight:"90vh", overflow:"hidden", display:"flex", flexDirection:"column",
        boxShadow:"0 24px 80px rgba(0,0,0,.8)" }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"20px 24px", borderBottom:`1px solid ${T.border}` }}>
          <h2 style={{ fontSize:16, fontWeight:700 }}>{title}</h2>
          <button onClick={onClose} style={{ width:32, height:32, borderRadius:8, background:T.card, border:`1px solid ${T.border}`,
            color:T.t2, fontSize:16, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>✕</button>
        </div>
        <div style={{ padding:24, overflowY:"auto", flex:1 }}>{children}</div>
      </div>
    </div>
  );
}

function Input({ label, type = "text", value, onChange, placeholder, min, step, prefix, suffix, disabled, hint }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
      {label && <label style={{ fontSize:12, fontWeight:600, color:T.t3, textTransform:"uppercase", letterSpacing:"0.6px" }}>{label}</label>}
      <div style={{ position:"relative" }}>
        {prefix && <span style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", color:T.t3, fontSize:13 }}>{prefix}</span>}
        <input type={type} value={value} onChange={onChange} placeholder={placeholder} min={min} step={step} disabled={disabled}
          style={{ width:"100%", background:T.navy, border:`1px solid ${T.border}`, borderRadius:10,
            padding:`10px ${suffix ? "36px" : "14px"} 10px ${prefix ? "32px" : "14px"}`, fontSize:13, color:T.t1, outline:"none", opacity: disabled ? 0.5 : 1 }}
          onFocus={e => e.target.style.borderColor = T.accent} onBlur={e => e.target.style.borderColor = T.border} />
        {suffix && <span style={{ position:"absolute", right:12, top:"50%", transform:"translateY(-50%)", color:T.t3, fontSize:13 }}>{suffix}</span>}
      </div>
      {hint && <span style={{ fontSize:11, color:T.t3 }}>{hint}</span>}
    </div>
  );
}

function Select({ label, value, onChange, children, disabled }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
      {label && <label style={{ fontSize:12, fontWeight:600, color:T.t3, textTransform:"uppercase", letterSpacing:"0.6px" }}>{label}</label>}
      <select value={value} onChange={onChange} disabled={disabled} style={{ width:"100%", background:T.navy, border:`1px solid ${T.border}`,
        borderRadius:10, padding:"10px 14px", fontSize:13, color:T.t1, outline:"none", cursor:"pointer", opacity: disabled ? 0.5 : 1 }}
        onFocus={e => e.target.style.borderColor = T.accent} onBlur={e => e.target.style.borderColor = T.border}>
        {children}
      </select>
    </div>
  );
}

function Textarea({ label, value, onChange, placeholder, rows = 3 }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
      {label && <label style={{ fontSize:12, fontWeight:600, color:T.t3, textTransform:"uppercase", letterSpacing:"0.6px" }}>{label}</label>}
      <textarea value={value} onChange={onChange} placeholder={placeholder} rows={rows} style={{ width:"100%", background:T.navy,
        border:`1px solid ${T.border}`, borderRadius:10, padding:"10px 14px", fontSize:13, color:T.t1, outline:"none", resize:"vertical" }}
        onFocus={e => e.target.style.borderColor = T.accent} onBlur={e => e.target.style.borderColor = T.border} />
    </div>
  );
}

function ProgressBar({ value, max, color = T.accent, height = 6 }) {
  const w = Math.min(100, (value / (max || 1)) * 100);
  return (
    <div style={{ background:T.border, borderRadius:99, height, overflow:"hidden" }}>
      <div style={{ width:`${w}%`, height:"100%", borderRadius:99, background:`linear-gradient(90deg, ${color}, ${color}cc)`, transition:"width .5s ease" }} />
    </div>
  );
}

function Alert({ children, variant = "warning", icon }) {
  const map = { warning:[T.amber,T.amberS], danger:[T.red,T.redS], info:[T.accent,T.accentS], success:[T.green,T.greenS] };
  const [c, bg] = map[variant];
  return (
    <div style={{ background:bg, border:`1px solid ${c}44`, borderRadius:12, padding:"12px 16px", marginBottom:16,
      display:"flex", alignItems:"center", gap:10, fontSize:13 }}>
      {icon && <span style={{ fontSize:16 }}>{icon}</span>}
      <span style={{ color:c }}>{children}</span>
    </div>
  );
}

function Toast({ message, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 3500); return () => clearTimeout(t); }, []);
  return (
    <div className="slide-up" style={{ position:"fixed", bottom:90, right:24, zIndex:9999, background:T.card,
      border:`1px solid ${T.green}44`, borderRadius:12, padding:"14px 20px", maxWidth:340,
      boxShadow:`0 8px 32px rgba(0,0,0,.6), 0 0 0 1px ${T.green}22`, display:"flex", alignItems:"center", gap:10, fontSize:13, fontWeight:500 }}>
      <span style={{ fontSize:18 }}>✅</span><span>{message}</span>
    </div>
  );
}

function SearchInput({ value, onChange, placeholder = "Buscar..." }) {
  return (
    <div style={{ position:"relative" }}>
      <span style={{ position:"absolute", left:11, top:"50%", transform:"translateY(-50%)", color:T.t3, fontSize:14 }}>🔍</span>
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} style={{ background:T.navy,
        border:`1px solid ${T.border}`, color:T.t1, borderRadius:10, padding:"8px 14px 8px 34px", fontSize:13, outline:"none", width:220 }}
        onFocus={e => e.target.style.borderColor = T.accent} onBlur={e => e.target.style.borderColor = T.border} />
    </div>
  );
}

function Table({ cols, rows, empty = "Sin datos", dense }) {
  return (
    <div style={{ overflowX:"auto" }}>
      <table style={{ width:"100%", borderCollapse:"collapse" }}>
        <thead>
          <tr>
            {cols.map(c => (
              <th key={c.key || c.label} style={{ textAlign: c.align || "left", fontSize:11, fontWeight:700, color:T.t3,
                textTransform:"uppercase", letterSpacing:"0.8px", padding: dense ? "8px 10px" : "10px 14px", borderBottom:`1px solid ${T.border}`, whiteSpace:"nowrap" }}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={cols.length} style={{ textAlign:"center", padding:40, color:T.t3, fontSize:13 }}>{empty}</td></tr>
          ) : rows.map((row, ri) => (
            <tr key={ri} onMouseEnter={e => e.currentTarget.style.background = T.cardHov} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
              {cols.map(c => (
                <td key={c.key || c.label} style={{ padding: dense ? "8px 10px" : "12px 14px", fontSize:13,
                  borderBottom: ri < rows.length - 1 ? `1px solid ${T.border}55` : "none", color: c.muted ? T.t2 : T.t1,
                  fontWeight: c.bold ? 600 : 400, textAlign: c.align || "left", ...c.style }}>
                  {c.render ? c.render(row) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PageHeader({ title, subtitle, children }) {
  return (
    <div style={{ padding:"28px 28px 20px", borderBottom:`1px solid ${T.border}`, display:"flex", alignItems:"center",
      justifyContent:"space-between", flexWrap:"wrap", gap:12, marginBottom:28, background:`linear-gradient(180deg, ${T.surface} 0%, transparent 100%)` }}>
      <div>
        <h1 style={{ fontSize:22, fontWeight:800, letterSpacing:"-0.5px", marginBottom:2 }}>{title}</h1>
        {subtitle && <p style={{ fontSize:13, color:T.t3 }}>{subtitle}</p>}
      </div>
      {children && <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>{children}</div>}
    </div>
  );
}

function Tabs({ tabs, active, onChange }) {
  return (
    <div style={{ display:"flex", gap:8, marginBottom:24, flexWrap:"wrap" }}>
      {tabs.map(t => (
        <button key={t.id} onClick={() => onChange(t.id)} style={{ padding:"8px 16px", borderRadius:10, fontSize:13, fontWeight:600,
          cursor:"pointer", background: active === t.id ? T.accentS : T.card, border:`1px solid ${active === t.id ? T.accent : T.border}`,
          color: active === t.id ? T.accent : T.t2 }}>{t.icon ? `${t.icon} ` : ""}{t.label}</button>
      ))}
    </div>
  );
}

function BranchBadge({ branchId }) {
  const b = BRANCHES.find(x => x.id === branchId);
  if (!b) return <span style={{ color:T.t3 }}>—</span>;
  return <Pill variant={b.isMain ? "green" : "blue"}>{b.isMain ? "🏢" : "🏪"} {b.name}</Pill>;
}

// ════════════════════════════════════════════════════════════
//  MOTOR CONTABLE — Partida doble, Libro Mayor, Balance
// ════════════════════════════════════════════════════════════

// Calcula movimientos (debe/haber) por cuenta a partir del libro diario
function computeLedger(journal, branchFilter) {
  const ledger = {}; // code -> { debit, credit }
  journal.forEach(entry => {
    if (branchFilter && branchFilter !== "todas" && entry.branch !== branchFilter) return;
    entry.lines.forEach(line => {
      if (!ledger[line.account]) ledger[line.account] = { debit: 0, credit: 0 };
      ledger[line.account].debit += line.debit || 0;
      ledger[line.account].credit += line.credit || 0;
    });
  });
  return ledger;
}

// Saldo de una cuenta según su naturaleza (D=Debe aumenta, H=Haber aumenta)
function accountBalance(code, ledger) {
  const mov = ledger[code] || { debit: 0, credit: 0 };
  const nat = accNature(code);
  return nat === "D" ? mov.debit - mov.credit : mov.credit - mov.debit;
}

// Suma saldos de todas las subcuentas de un código padre (para grupos/encabezados)
function groupBalance(parentCode, ledger) {
  const children = CHART_OF_ACCOUNTS.filter(a => a.parent === parentCode);
  if (children.length === 0) return accountBalance(parentCode, ledger);
  return children.reduce((sum, c) => sum + (c.type === "detail" ? accountBalance(c.code, ledger) : groupBalance(c.code, ledger)), 0);
}

// Balance de Comprobación: cada cuenta con saldo inicial=0 (simplificado), debe, haber, saldo final
function buildTrialBalance(journal, branchFilter) {
  const ledger = computeLedger(journal, branchFilter);
  return POSTABLE_ACCOUNTS.map(acc => {
    const mov = ledger[acc.code] || { debit: 0, credit: 0 };
    const saldo = accountBalance(acc.code, ledger);
    return { ...acc, debit: mov.debit, credit: mov.credit, balance: saldo };
  }).filter(r => r.debit !== 0 || r.credit !== 0);
}

// Estado de Resultados a partir del libro diario
function buildIncomeStatement(journal, branchFilter) {
  const ledger = computeLedger(journal, branchFilter);
  const ventas      = groupBalance("4101", ledger);
  const otrosIng    = groupBalance("4102", ledger);
  const costoVentas = groupBalance("5101", ledger);
  const gastosAdmin = groupBalance("6101", ledger);
  const gastosVenta = groupBalance("6102", ledger);
  const gastosFin   = groupBalance("6103", ledger);
  const otrosEgr    = groupBalance("6104", ledger);
  const difCambiario= groupBalance("6105", ledger);
  const utilidadBruta = ventas - costoVentas;
  const totalGastosOp = gastosAdmin + gastosVenta + gastosFin + otrosEgr + difCambiario;
  const utilidadOp = utilidadBruta + otrosIng - totalGastosOp;
  return { ventas, otrosIng, costoVentas, utilidadBruta, gastosAdmin, gastosVenta, gastosFin, otrosEgr, difCambiario, totalGastosOp, utilidadOp };
}

// Balance General a partir del libro diario
function buildBalanceSheet(journal, branchFilter) {
  const ledger = computeLedger(journal, branchFilter);
  const is = buildIncomeStatement(journal, branchFilter);
  const activoCirculante = groupBalance("11", ledger);
  const activoFijo = groupBalance("1201", ledger) - groupBalance("1301", ledger);
  const activoDiferido = groupBalance("1401", ledger);
  const totalActivo = activoCirculante + activoFijo + activoDiferido;
  const pasivoCirculante = groupBalance("2101", ledger) + groupBalance("2102", ledger) + groupBalance("2103", ledger) + groupBalance("2104", ledger);
  const pasivoFijo = groupBalance("2201", ledger);
  const totalPasivo = pasivoCirculante + pasivoFijo;
  const capitalSocial = groupBalance("3101", ledger) + groupBalance("3102", ledger);
  const utilidadAcum = groupBalance("3103", ledger);
  const utilidadEjercicio = is.utilidadOp;
  const totalCapital = capitalSocial + utilidadAcum + utilidadEjercicio;
  return { activoCirculante, activoFijo, activoDiferido, totalActivo, pasivoCirculante, pasivoFijo, totalPasivo,
    capitalSocial, utilidadAcum, utilidadEjercicio, totalCapital, totalPasivoCapital: totalPasivo + totalCapital };
}

// Movimientos detallados (auxiliar) de una cuenta específica
function accountMovements(code, journal, branchFilter) {
  const moves = [];
  journal.forEach(entry => {
    if (branchFilter && branchFilter !== "todas" && entry.branch !== branchFilter) return;
    entry.lines.forEach(line => {
      if (line.account === code) {
        moves.push({ date: entry.date, ref: entry.ref, desc: entry.desc, debit: line.debit, credit: line.credit, branch: entry.branch });
      }
    });
  });
  return moves.sort((a, b) => a.date.localeCompare(b.date));
}

function validateEntry(lines) {
  const debit = lines.reduce((a, l) => a + (Number(l.debit) || 0), 0);
  const credit = lines.reduce((a, l) => a + (Number(l.credit) || 0), 0);
  return { debit, credit, balanced: Math.abs(debit - credit) < 0.01, diff: debit - credit };
}

// ════════════════════════════════════════════════════════════
//  NAVEGACIÓN
// ════════════════════════════════════════════════════════════
const NAV = [
  { section: "Principal", items: [
    { id: "dashboard",  label: "Dashboard Ejecutivo", icon: "⬡" },
    { id: "pos",        label: "Punto de Venta",      icon: "🛒", badge: "POS" },
    { id: "ventas",     label: "Ventas",               icon: "💰" },
    { id: "inventario", label: "Inventario",            icon: "📦" },
    { id: "sucursales", label: "Sucursales",            icon: "🏪" },
  ]},
  { section: "Contabilidad", items: [
    { id: "diario",       label: "Libro Diario",         icon: "📔" },
    { id: "mayor",        label: "Libro Mayor",          icon: "📒" },
    { id: "balanza",      label: "Balanza de Comprobación", icon: "⚖️" },
    { id: "catalogo",     label: "Catálogo de Cuentas",  icon: "🗂️" },
    { id: "estados",      label: "Estados Financieros",  icon: "📊" },
  ]},
  { section: "Relaciones", items: [
    { id: "clientes",    label: "Clientes / CxC", icon: "👥" },
    { id: "proveedores", label: "Proveedores / CxP", icon: "🤝" },
  ]},
  { section: "Inteligencia", items: [
    { id: "reportes", label: "Reportes",       icon: "📋" },
    { id: "ia",       label: "IA & Insights",  icon: "🧠", badge: "NEW" },
    { id: "metas",    label: "Metas & KPIs",   icon: "🎯" },
  ]},
  { section: "Sistema", items: [
    { id: "config", label: "Configuración", icon: "⚙️" },
  ]},
];

function Sidebar({ active, onNav, products, currentBranch, setCurrentBranch }) {
  const lowStock = products.filter(p => Object.values(p.stockByBranch).some(s => s > 0 && s <= p.minStock)).length;
  const noStock  = products.filter(p => Object.values(p.stockByBranch).every(s => s === 0)).length;

  return (
    <aside style={{ width:230, minHeight:"100vh", background:T.surface, borderRight:`1px solid ${T.border}`,
      display:"flex", flexDirection:"column", position:"fixed", left:0, top:0, bottom:0, zIndex:200 }}>
      <div style={{ padding:"22px 20px 18px", borderBottom:`1px solid ${T.border}` }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:36, height:36, borderRadius:10, background:`linear-gradient(135deg, ${T.accent}, #7B5FFF)`,
            display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, fontWeight:900, color:"#fff",
            boxShadow:`0 4px 12px ${T.accent}66` }}>L</div>
          <div>
            <div style={{ fontSize:18, fontWeight:900, letterSpacing:"-0.8px", background:`linear-gradient(90deg, ${T.t1}, ${T.accent})`,
              WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>Ledger One</div>
            <div style={{ fontSize:9, color:T.t3, letterSpacing:"1.5px", textTransform:"uppercase" }}>ERP Multisucursal</div>
          </div>
        </div>
      </div>

      {/* Selector de sucursal */}
      <div style={{ padding:"12px 16px 0" }}>
        <label style={{ fontSize:9, fontWeight:700, color:T.t4, letterSpacing:"1px", textTransform:"uppercase" }}>Sucursal Activa</label>
        <select value={currentBranch} onChange={e => setCurrentBranch(e.target.value)} style={{ width:"100%", marginTop:6,
          background:T.card, border:`1px solid ${T.border}`, borderRadius:9, padding:"8px 10px", fontSize:12, color:T.t1, cursor:"pointer" }}>
          <option value="todas">🏢 Consolidado (Todas)</option>
          {BRANCHES.map(b => <option key={b.id} value={b.id}>{b.isMain ? "🏢" : "🏪"} {b.name}</option>)}
        </select>
      </div>

      {(lowStock + noStock) > 0 && (
        <div style={{ margin:"12px 16px 0", background:T.redS, border:`1px solid ${T.red}44`, borderRadius:10, padding:"8px 12px", display:"flex", alignItems:"center", gap:8 }}>
          <span style={{ fontSize:14 }}>⚠️</span>
          <span style={{ fontSize:11, color:T.red, fontWeight:600 }}>{lowStock + noStock} alertas de inventario</span>
        </div>
      )}

      <nav style={{ flex:1, padding:"12px 10px", overflowY:"auto" }}>
        {NAV.map(section => (
          <div key={section.section}>
            <div style={{ fontSize:9, fontWeight:700, color:T.t4, letterSpacing:"1.5px", textTransform:"uppercase", padding:"12px 10px 6px" }}>{section.section}</div>
            {section.items.map(item => {
              const isActive = active === item.id;
              return (
                <div key={item.id} onClick={() => onNav(item.id)} style={{ display:"flex", alignItems:"center", justifyContent:"space-between",
                  padding:"9px 12px", borderRadius:10, cursor:"pointer", marginBottom:2, fontSize:13, fontWeight:500, transition:"all .15s",
                  color: isActive ? T.accent : T.t2, background: isActive ? T.accentS : "transparent", border:`1px solid ${isActive ? T.accent+"44" : "transparent"}` }}
                  onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = T.card; }}
                  onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = "transparent"; }}>
                  <div style={{ display:"flex", alignItems:"center", gap:9 }}><span style={{ fontSize:15 }}>{item.icon}</span>{item.label}</div>
                  {item.badge && <span style={{ fontSize:9, fontWeight:700, padding:"2px 6px", borderRadius:6, background:T.purple, color:"#fff" }}>{item.badge}</span>}
                </div>
              );
            })}
          </div>
        ))}
      </nav>

      <div style={{ padding:14, borderTop:`1px solid ${T.border}` }}>
        <div style={{ background:T.card, borderRadius:12, padding:"12px 14px", border:`1px solid ${T.border}` }}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <div style={{ width:34, height:34, borderRadius:9, background:`linear-gradient(135deg, ${T.green}, ${T.accent})`,
              display:"flex", alignItems:"center", justifyContent:"center", fontWeight:800, fontSize:14, color:T.navy }}>P</div>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontSize:12, fontWeight:700, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>PACA LOCA, S.A.</div>
              <div style={{ fontSize:10, color:T.t3, display:"flex", alignItems:"center", gap:4, marginTop:2 }}>
                <span style={{ width:6, height:6, borderRadius:"50%", background:T.green, display:"inline-block" }} />
                7 Sucursales · Managua/Estelí
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}

function MobileNav({ active, onNav }) {
  const items = [
    { id:"dashboard", label:"Inicio", icon:"⬡" },
    { id:"pos",       label:"Vender", icon:"🛒" },
    { id:"diario",    label:"Diario", icon:"📔" },
    { id:"inventario",label:"Stock",  icon:"📦" },
    { id:"estados",   label:"EEFF",   icon:"📊" },
  ];
  return (
    <nav className="mobile-nav" style={{ position:"fixed", bottom:0, left:0, right:0, zIndex:300, background:T.surface, borderTop:`1px solid ${T.border}`, display:"flex" }}>
      {items.map(item => {
        const isActive = active === item.id;
        return (
          <button key={item.id} onClick={() => onNav(item.id)} style={{ flex:1, padding:"10px 0", display:"flex", flexDirection:"column",
            alignItems:"center", gap:4, color: isActive ? T.accent : T.t3 }}>
            <span style={{ fontSize:20 }}>{item.icon}</span>
            <span style={{ fontSize:9, fontWeight:600 }}>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

// ════════════════════════════════════════════════════════════
//  DASHBOARD EJECUTIVO
// ════════════════════════════════════════════════════════════
function Dashboard({ journal, products, clients, suppliers, currentBranch, onNav }) {
  const is = buildIncomeStatement(journal, currentBranch);
  const bs = buildBalanceSheet(journal, currentBranch);

  const branchSales = BRANCHES.map(b => {
    const ledger = computeLedger(journal, b.id);
    const accCode = { bolonia:"4101-007", ciudadj:"4101-001", huembes:"4101-002", lindav:"4101-003", esteli:"4101-004", rex:"4101-005", ivanm:"4101-006" }[b.id];
    return { name: b.name, ventas: accountBalance(accCode, ledger) };
  }).sort((a,b) => b.ventas - a.ventas);

  const lowStock = products.filter(p => Object.entries(p.stockByBranch).some(([br, s]) => (currentBranch==="todas"||br===currentBranch) && s > 0 && s <= p.minStock));
  const noStock  = products.filter(p => {
    const relevant = currentBranch === "todas" ? Object.values(p.stockByBranch) : [p.stockByBranch[currentBranch] || 0];
    return relevant.every(s => s === 0);
  });
  const totalCxC = clients.reduce((a,c) => a + c.pending, 0);
  const totalCxP = suppliers.reduce((a,s) => a + s.pending, 0);

  const topProducts = [...products].sort((a,b) => b.sold - a.sold).slice(0, 5);
  const PIE_COLORS = [T.accent, T.green, T.amber, T.red, T.purple, T.cyan, T.t2];

  return (
    <div>
      <PageHeader title="Dashboard Ejecutivo" subtitle={`${currentBranch === "todas" ? "Vista Consolidada — 7 Sucursales" : BRANCHES.find(b=>b.id===currentBranch)?.name} · ${new Date().toLocaleDateString("es-NI",{day:"numeric",month:"long",year:"numeric"})}`}>
        <Btn variant="secondary" size="sm" onClick={() => onNav("estados")}>📊 Estados Financieros</Btn>
        <Btn size="sm" onClick={() => onNav("pos")}>🛒 Nueva Venta</Btn>
      </PageHeader>

      <div style={{ padding:"0 28px" }}>
        {noStock.length > 0 && <Alert variant="danger" icon="🚫"><strong>{noStock.length} producto(s) sin stock</strong> en la vista actual.</Alert>}
        {lowStock.length > 0 && <Alert variant="warning" icon="⚠️"><strong>{lowStock.length} producto(s)</strong> con stock bajo el mínimo.</Alert>}
        {totalCxC > 0 && <Alert variant="info" icon="💳"><strong>{fmt(totalCxC)}</strong> pendientes por cobrar a clientes.</Alert>}

        <div style={{ display:"grid", gridTemplateColumns:"repeat(4, 1fr)", gap:16, marginBottom:24 }}>
          <Css>{`@media(max-width:1024px){.kpi-grid{grid-template-columns:repeat(2,1fr)!important}}`}</Css>
          <StatCard icon="💰" label="Ventas del Período" value={fmtK(is.ventas)} color="green" />
          <StatCard icon="📦" label="Costo de Ventas"     value={fmtK(is.costoVentas)} color="amber" />
          <StatCard icon="✨" label="Utilidad Bruta"      value={fmtK(is.utilidadBruta)} color="cyan" />
          <StatCard icon="📈" label="Utilidad de Operación" value={fmtK(is.utilidadOp)} color={is.utilidadOp >= 0 ? "green" : "red"} />
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20, marginBottom:24 }}>
          <Css>{`@media(max-width:768px){.dash-2col{grid-template-columns:1fr!important}}`}</Css>
          <Card>
            <SectionTitle title="📊 Ventas vs Costos vs Gastos — 2026" />
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={MONTHLY_DATA}>
                <defs>
                  <linearGradient id="gV" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={T.accent} stopOpacity={0.3} /><stop offset="95%" stopColor={T.accent} stopOpacity={0} /></linearGradient>
                  <linearGradient id="gG" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={T.red} stopOpacity={0.3} /><stop offset="95%" stopColor={T.red} stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={T.border} />
                <XAxis dataKey="month" stroke={T.t3} tick={{ fontSize:11 }} />
                <YAxis stroke={T.t3} tick={{ fontSize:11 }} tickFormatter={v => `${(v/1000000).toFixed(1)}M`} />
                <Tooltip formatter={v => fmt(v)} contentStyle={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:10, fontSize:12 }} />
                <Area type="monotone" dataKey="ventas" stroke={T.accent} fill="url(#gV)" strokeWidth={2} name="Ventas" />
                <Area type="monotone" dataKey="gastos" stroke={T.red} fill="url(#gG)" strokeWidth={2} name="Gastos" />
              </AreaChart>
            </ResponsiveContainer>
          </Card>

          <Card>
            <SectionTitle title="🏪 Ventas por Sucursal — Mes Actual" />
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={branchSales} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={T.border} horizontal={false} />
                <XAxis type="number" stroke={T.t3} tick={{ fontSize:10 }} tickFormatter={v => `${v/1000}k`} />
                <YAxis type="category" dataKey="name" stroke={T.t3} tick={{ fontSize:11 }} width={100} />
                <Tooltip formatter={v => fmt(v)} contentStyle={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:10, fontSize:12 }} />
                <Bar dataKey="ventas" radius={[0,4,4,0]}>
                  {branchSales.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20, marginBottom:24 }}>
          <Card>
            <SectionTitle title="🏆 Productos Más Vendidos" action={<Btn variant="ghost" size="sm" onClick={() => onNav("inventario")}>Ver todos →</Btn>} />
            {topProducts.map((p,i) => (
              <div key={p.id} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"10px 0", borderBottom: i<4?`1px solid ${T.border}55`:"none" }}>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <span style={{ fontSize:18, width:22 }}>{i===0?"🥇":i===1?"🥈":i===2?"🥉":`${i+1}.`}</span>
                  <div><div style={{ fontSize:13, fontWeight:600 }}>{p.name}</div><div style={{ fontSize:11, color:T.t3 }}>{p.sold} unidades · {p.sku}</div></div>
                </div>
                <div style={{ textAlign:"right" }}>
                  <div style={{ fontSize:13, fontWeight:700, color:T.green }}>{fmtK(p.price * p.sold)}</div>
                  <div style={{ fontSize:11, color:T.t3 }}>{(((p.price-p.cost)/p.price)*100).toFixed(0)}% margen</div>
                </div>
              </div>
            ))}
          </Card>

          <Card>
            <SectionTitle title="⚖️ Resumen Balance General" action={<Btn variant="ghost" size="sm" onClick={() => onNav("estados")}>Ver completo →</Btn>} />
            {[
              { label:"Activo Circulante", value: bs.activoCirculante, c:T.accent },
              { label:"Activo Fijo",       value: bs.activoFijo, c:T.cyan },
              { label:"Total Activo",      value: bs.totalActivo, c:T.green, bold:true },
              { label:"Total Pasivo",      value: bs.totalPasivo, c:T.red },
              { label:"Total Capital",     value: bs.totalCapital, c:T.purple, bold:true },
            ].map(r => (
              <div key={r.label} style={{ display:"flex", justifyContent:"space-between", padding:"9px 0", borderBottom:`1px solid ${T.border}55` }}>
                <span style={{ fontSize:13, color: r.bold ? T.t1 : T.t2, fontWeight: r.bold ? 700 : 400 }}>{r.label}</span>
                <span style={{ fontSize:13, fontWeight:700, color:r.c }}>{fmt(r.value)}</span>
              </div>
            ))}
          </Card>
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"repeat(4, 1fr)", gap:16 }}>
          {[
            { label:"Cuentas por Cobrar", value: fmt(totalCxC), icon:"⏳", c:T.amber },
            { label:"Cuentas por Pagar",  value: fmt(totalCxP), icon:"📤", c:T.red },
            { label:"Margen Bruto",       value: `${pct(is.utilidadBruta, is.ventas)}%`, icon:"📐", c:T.green },
            { label:"Productos Activos",  value: products.length, icon:"📦", c:T.cyan },
          ].map(k => (
            <div key={k.label} style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:14, padding:"16px 18px" }}>
              <div style={{ fontSize:20, marginBottom:6 }}>{k.icon}</div>
              <div style={{ fontSize:20, fontWeight:800, color:k.c, letterSpacing:"-0.5px" }}>{k.value}</div>
              <div style={{ fontSize:11, color:T.t3, marginTop:4, textTransform:"uppercase", letterSpacing:"0.5px" }}>{k.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════
//  LIBRO DIARIO — Registro de Partida Doble
// ════════════════════════════════════════════════════════════
function LibroDiario({ journal, addEntry, currentBranch, showToast }) {
  const [showModal, setShowModal] = useState(false);
  const [detail, setDetail] = useState(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ date: TODAY, ref: "", desc: "", branch: currentBranch === "todas" ? "bolonia" : currentBranch, lines: [{ account:"", debit:"", credit:"" }, { account:"", debit:"", credit:"" }] });

  const filtered = journal.filter(e => currentBranch === "todas" || e.branch === currentBranch)
    .filter(e => e.desc.toLowerCase().includes(search.toLowerCase()) || e.ref.toLowerCase().includes(search.toLowerCase()))
    .sort((a,b) => b.date.localeCompare(a.date));

  const totalDebit  = journal.filter(e => currentBranch==="todas"||e.branch===currentBranch).reduce((a,e)=>a+e.lines.reduce((s,l)=>s+(l.debit||0),0),0);
  const totalCredit = journal.filter(e => currentBranch==="todas"||e.branch===currentBranch).reduce((a,e)=>a+e.lines.reduce((s,l)=>s+(l.credit||0),0),0);

  const v = validateEntry(form.lines);

  const updateLine = (i, field, val) => {
    setForm(f => { const lines = [...f.lines]; lines[i] = { ...lines[i], [field]: val }; return { ...f, lines }; });
  };
  const addLine = () => setForm(f => ({ ...f, lines: [...f.lines, { account:"", debit:"", credit:"" }] }));
  const removeLine = (i) => setForm(f => ({ ...f, lines: f.lines.filter((_,idx)=>idx!==i) }));

  const handleSubmit = () => {
    const cleanLines = form.lines.filter(l => l.account && (Number(l.debit)>0 || Number(l.credit)>0))
      .map(l => ({ account: l.account, debit: Number(l.debit)||0, credit: Number(l.credit)||0 }));
    if (cleanLines.length < 2) { showToast("Se necesitan al menos 2 líneas contables"); return; }
    const check = validateEntry(cleanLines);
    if (!check.balanced) { showToast(`⚠️ Asiento desbalanceado: diferencia de ${fmt(check.diff)}`); return; }
    addEntry({ id: genId(), num: `CD-${String(journal.length+1).padStart(3,"0")}`, date: form.date, ref: form.ref || `CD No.${journal.length+1}`, desc: form.desc, branch: form.branch, lines: cleanLines, posted: true });
    setForm({ date: TODAY, ref:"", desc:"", branch: currentBranch === "todas" ? "bolonia" : currentBranch, lines: [{account:"",debit:"",credit:""},{account:"",debit:"",credit:""}] });
    setShowModal(false);
    showToast("✅ Asiento contable registrado");
  };

  return (
    <div>
      <PageHeader title="Libro Diario" subtitle={`Comprobantes de Diario (CD) · Partida Doble · ${filtered.length} asientos`}>
        <Btn variant="secondary" size="sm">⬇️ Exportar</Btn>
        <Btn onClick={() => setShowModal(true)}>+ Nuevo Asiento</Btn>
      </PageHeader>

      <div style={{ padding:"0 28px" }}>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3, 1fr)", gap:16, marginBottom:24 }}>
          <StatCard icon="📔" label="Total Asientos" value={filtered.length} color="blue" />
          <StatCard icon="⬆️" label="Total Debe"     value={fmt(totalDebit)} color="green" />
          <StatCard icon="⬇️" label="Total Haber"    value={fmt(totalCredit)} color="amber" />
        </div>

        {Math.abs(totalDebit - totalCredit) < 0.01 ? (
          <Alert variant="success" icon="✅">El libro diario está balanceado. Debe = Haber = {fmt(totalDebit)}</Alert>
        ) : (
          <Alert variant="danger" icon="⚠️">Diferencia detectada: {fmt(totalDebit - totalCredit)}</Alert>
        )}

        <Card>
          <SectionTitle title="Comprobantes Registrados" action={<SearchInput value={search} onChange={setSearch} placeholder="Buscar por descripción o referencia..." />} />
          <Table
            cols={[
              { label:"Fecha", key:"date", muted:true },
              { label:"No.", key:"ref", bold:true },
              { label:"Descripción", render: r => <span style={{ maxWidth:320, display:"inline-block" }}>{r.desc}</span> },
              { label:"Sucursal", render: r => <BranchBadge branchId={r.branch} /> },
              { label:"Debe",  render: r => <span style={{ color:T.green, fontWeight:700 }}>{fmt(r.lines.reduce((a,l)=>a+l.debit,0))}</span>, align:"right" },
              { label:"Haber", render: r => <span style={{ color:T.amber, fontWeight:700 }}>{fmt(r.lines.reduce((a,l)=>a+l.credit,0))}</span>, align:"right" },
              { label:"", render: r => <Btn variant="ghost" size="sm" onClick={() => setDetail(r)}>Ver →</Btn> },
            ]}
            rows={filtered}
            empty="No hay asientos contables registrados"
          />
        </Card>
      </div>

      {showModal && (
        <Modal title="Nuevo Asiento Contable (Comprobante de Diario)" onClose={() => setShowModal(false)} wide>
          <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:12 }}>
              <Input label="Fecha" type="date" value={form.date} onChange={e => setForm({...form, date:e.target.value})} />
              <Input label="Referencia" value={form.ref} onChange={e => setForm({...form, ref:e.target.value})} placeholder={`CD No.${journal.length+1}`} />
              <Select label="Sucursal" value={form.branch} onChange={e => setForm({...form, branch:e.target.value})}>
                {BRANCHES.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </Select>
            </div>
            <Textarea label="Concepto / Descripción" value={form.desc} onChange={e => setForm({...form, desc:e.target.value})} placeholder="Ej: Registrando ingresos por ventas del mes..." rows={2} />

            <div>
              <label style={{ fontSize:12, fontWeight:600, color:T.t3, textTransform:"uppercase", letterSpacing:"0.6px", display:"block", marginBottom:8 }}>Líneas Contables (Debe / Haber)</label>
              {form.lines.map((line, i) => (
                <div key={i} style={{ display:"grid", gridTemplateColumns:"2fr 1fr 1fr 32px", gap:8, marginBottom:8, alignItems:"end" }}>
                  <Select value={line.account} onChange={e => updateLine(i,"account",e.target.value)}>
                    <option value="">Seleccionar cuenta...</option>
                    {POSTABLE_ACCOUNTS.map(a => <option key={a.code} value={a.code}>{a.code} — {a.name}</option>)}
                  </Select>
                  <Input type="number" min="0" placeholder="Debe" value={line.debit} onChange={e => updateLine(i,"debit",e.target.value)} prefix="C$" />
                  <Input type="number" min="0" placeholder="Haber" value={line.credit} onChange={e => updateLine(i,"credit",e.target.value)} prefix="C$" />
                  <button onClick={() => removeLine(i)} style={{ color:T.red, fontSize:16, padding:8 }}>✕</button>
                </div>
              ))}
              <Btn variant="secondary" size="sm" onClick={addLine}>+ Agregar línea</Btn>
            </div>

            <div style={{ background: v.balanced ? T.greenS : T.redS, border:`1px solid ${v.balanced ? T.green : T.red}44`, borderRadius:12, padding:16 }}>
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6, fontSize:13 }}>
                <span style={{ color:T.t2 }}>Total Debe</span><span style={{ fontWeight:700, color:T.green }}>{fmt(v.debit)}</span>
              </div>
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6, fontSize:13 }}>
                <span style={{ color:T.t2 }}>Total Haber</span><span style={{ fontWeight:700, color:T.amber }}>{fmt(v.credit)}</span>
              </div>
              <div style={{ display:"flex", justifyContent:"space-between", paddingTop:8, borderTop:`1px solid ${T.border}`, fontSize:14, fontWeight:800 }}>
                <span>{v.balanced ? "✅ Balanceado" : "⚠️ Diferencia"}</span>
                <span style={{ color: v.balanced ? T.green : T.red }}>{fmt(Math.abs(v.diff))}</span>
              </div>
            </div>

            <Btn full disabled={!v.balanced} onClick={handleSubmit}>✅ Registrar Asiento Contable</Btn>
          </div>
        </Modal>
      )}

      {detail && (
        <Modal title={`Comprobante ${detail.ref}`} onClose={() => setDetail(null)} wide>
          <div style={{ marginBottom:16 }}>
            <div style={{ fontSize:12, color:T.t3, marginBottom:4 }}>{detail.date} · <BranchBadge branchId={detail.branch} /></div>
            <div style={{ fontSize:14, fontWeight:600 }}>{detail.desc}</div>
          </div>
          <Table
            cols={[
              { label:"Código", render: r => <span style={{ fontWeight:700, color:T.accent }}>{r.account}</span> },
              { label:"Cuenta", render: r => accLabel(r.account).split(" — ")[1] },
              { label:"Debe",  render: r => r.debit > 0 ? <span style={{ color:T.green, fontWeight:700 }}>{fmt(r.debit)}</span> : "—", align:"right" },
              { label:"Haber", render: r => r.credit > 0 ? <span style={{ color:T.amber, fontWeight:700 }}>{fmt(r.credit)}</span> : "—", align:"right" },
            ]}
            rows={detail.lines}
          />
          <div style={{ display:"flex", justifyContent:"space-between", marginTop:16, padding:14, background:T.navy, borderRadius:10, fontSize:14, fontWeight:800 }}>
            <span>TOTALES</span>
            <div style={{ display:"flex", gap:24 }}>
              <span style={{ color:T.green }}>{fmt(detail.lines.reduce((a,l)=>a+l.debit,0))}</span>
              <span style={{ color:T.amber }}>{fmt(detail.lines.reduce((a,l)=>a+l.credit,0))}</span>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════
//  LIBRO MAYOR — Auxiliar por Cuenta
// ════════════════════════════════════════════════════════════
function LibroMayor({ journal, currentBranch }) {
  const [selectedAccount, setSelectedAccount] = useState(POSTABLE_ACCOUNTS[0].code);
  const movements = accountMovements(selectedAccount, journal, currentBranch);
  const nat = accNature(selectedAccount);
  let running = 0;
  const withRunning = movements.map(m => {
    running += nat === "D" ? (m.debit - m.credit) : (m.credit - m.debit);
    return { ...m, running };
  });
  const totalDebit = movements.reduce((a,m)=>a+m.debit,0);
  const totalCredit = movements.reduce((a,m)=>a+m.credit,0);

  const accountsWithMovement = POSTABLE_ACCOUNTS.filter(a => accountMovements(a.code, journal, currentBranch).length > 0);

  return (
    <div>
      <PageHeader title="Libro Mayor" subtitle="Auxiliar de movimientos por cuenta contable" />
      <div style={{ padding:"0 28px" }}>
        <div style={{ display:"grid", gridTemplateColumns:"300px 1fr", gap:20 }}>
          <Css>{`@media(max-width:900px){.mayor-grid{grid-template-columns:1fr!important}}`}</Css>
          <Card style={{ maxHeight:600, overflowY:"auto" }}>
            <SectionTitle title="Cuentas con Movimiento" />
            {accountsWithMovement.map(a => (
              <div key={a.code} onClick={() => setSelectedAccount(a.code)} style={{ padding:"10px 12px", borderRadius:8, cursor:"pointer",
                marginBottom:4, background: selectedAccount === a.code ? T.accentS : "transparent", border:`1px solid ${selectedAccount === a.code ? T.accent : "transparent"}` }}>
                <div style={{ fontSize:12, fontWeight:700, color: selectedAccount === a.code ? T.accent : T.t1 }}>{a.code}</div>
                <div style={{ fontSize:11, color:T.t3 }}>{a.name}</div>
              </div>
            ))}
          </Card>

          <div>
            <Card>
              <SectionTitle title={`📒 ${accLabel(selectedAccount)}`} action={<Pill variant={nat === "D" ? "blue" : "amber"}>Naturaleza: {nat === "D" ? "Deudora" : "Acreedora"}</Pill>} />
              <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12, marginBottom:20 }}>
                <div style={{ background:T.navy, borderRadius:10, padding:14 }}>
                  <div style={{ fontSize:11, color:T.t3 }}>Total Debe</div>
                  <div style={{ fontSize:18, fontWeight:800, color:T.green }}>{fmt(totalDebit)}</div>
                </div>
                <div style={{ background:T.navy, borderRadius:10, padding:14 }}>
                  <div style={{ fontSize:11, color:T.t3 }}>Total Haber</div>
                  <div style={{ fontSize:18, fontWeight:800, color:T.amber }}>{fmt(totalCredit)}</div>
                </div>
                <div style={{ background:T.navy, borderRadius:10, padding:14 }}>
                  <div style={{ fontSize:11, color:T.t3 }}>Saldo Final</div>
                  <div style={{ fontSize:18, fontWeight:800, color: running >= 0 ? T.accent : T.red }}>{fmt(running)}</div>
                </div>
              </div>
              <Table
                cols={[
                  { label:"Fecha", key:"date", muted:true },
                  { label:"Referencia", key:"ref" },
                  { label:"Concepto", render: r => <span style={{ maxWidth:280, display:"inline-block", fontSize:12 }}>{r.desc}</span> },
                  { label:"Sucursal", render: r => <BranchBadge branchId={r.branch} /> },
                  { label:"Debe", render: r => r.debit > 0 ? fmt(r.debit) : "—", align:"right" },
                  { label:"Haber", render: r => r.credit > 0 ? fmt(r.credit) : "—", align:"right" },
                  { label:"Saldo", render: r => <span style={{ fontWeight:700 }}>{fmt(r.running)}</span>, align:"right" },
                ]}
                rows={withRunning}
                empty="Esta cuenta no tiene movimientos"
                dense
              />
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════
//  BALANZA DE COMPROBACIÓN
// ════════════════════════════════════════════════════════════
function BalanzaComprobacion({ journal, currentBranch }) {
  const trial = buildTrialBalance(journal, currentBranch);
  const totalDebit = trial.reduce((a,r)=>a+r.debit,0);
  const totalCredit = trial.reduce((a,r)=>a+r.credit,0);
  const totalBalanceD = trial.filter(r=>r.balance>0).reduce((a,r)=>a+r.balance,0);
  const totalBalanceH = trial.filter(r=>r.balance<0).reduce((a,r)=>a-r.balance,0);

  return (
    <div>
      <PageHeader title="Balanza de Comprobación" subtitle="Verificación de igualdad Debe = Haber por cuenta">
        <Btn variant="secondary" size="sm">⬇️ Exportar Excel</Btn>
      </PageHeader>
      <div style={{ padding:"0 28px" }}>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:16, marginBottom:24 }}>
          <StatCard icon="⬆️" label="Total Movimientos Debe" value={fmt(totalDebit)} color="green" />
          <StatCard icon="⬇️" label="Total Movimientos Haber" value={fmt(totalCredit)} color="amber" />
        </div>
        {Math.abs(totalDebit - totalCredit) < 0.01 ? (
          <Alert variant="success" icon="✅">La balanza está cuadrada: Debe = Haber = {fmt(totalDebit)}</Alert>
        ) : (
          <Alert variant="danger" icon="⚠️">Descuadre detectado de {fmt(totalDebit - totalCredit)}. Revisa los asientos del Libro Diario.</Alert>
        )}
        <Card>
          <SectionTitle title="Saldos por Cuenta" />
          <Table
            cols={[
              { label:"Código", key:"code", bold:true },
              { label:"Cuenta", key:"name" },
              { label:"Naturaleza", render: r => <Pill variant={r.nature==="D"?"blue":"amber"}>{r.nature==="D"?"Deudora":"Acreedora"}</Pill> },
              { label:"Debe", render: r => r.debit > 0 ? fmt(r.debit) : "—", align:"right" },
              { label:"Haber", render: r => r.credit > 0 ? fmt(r.credit) : "—", align:"right" },
              { label:"Saldo Deudor", render: r => r.balance > 0 ? <span style={{ color:T.green, fontWeight:700 }}>{fmt(r.balance)}</span> : "—", align:"right" },
              { label:"Saldo Acreedor", render: r => r.balance < 0 ? <span style={{ color:T.amber, fontWeight:700 }}>{fmt(-r.balance)}</span> : "—", align:"right" },
            ]}
            rows={trial}
            empty="No hay movimientos registrados"
            dense
          />
          <div style={{ display:"flex", justifyContent:"flex-end", gap:32, marginTop:16, padding:14, background:T.navy, borderRadius:10, fontSize:14, fontWeight:800 }}>
            <span>TOTALES:</span>
            <span style={{ color:T.green }}>Deudor: {fmt(totalBalanceD)}</span>
            <span style={{ color:T.amber }}>Acreedor: {fmt(totalBalanceH)}</span>
          </div>
        </Card>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════
//  CATÁLOGO DE CUENTAS
// ════════════════════════════════════════════════════════════
function CatalogoCuentas({ journal, currentBranch }) {
  const [search, setSearch] = useState("");
  const ledger = computeLedger(journal, currentBranch);
  const filtered = CHART_OF_ACCOUNTS.filter(a => a.name.toLowerCase().includes(search.toLowerCase()) || a.code.includes(search));

  return (
    <div>
      <PageHeader title="Catálogo de Cuentas" subtitle={`${CHART_OF_ACCOUNTS.filter(a=>a.type==='detail').length} cuentas de detalle · Estructura contable de 4 dígitos`}>
        <Btn variant="secondary" size="sm">+ Nueva Cuenta</Btn>
      </PageHeader>
      <div style={{ padding:"0 28px" }}>
        <div style={{ marginBottom:16 }}><SearchInput value={search} onChange={setSearch} placeholder="Buscar cuenta por código o nombre..." /></div>
        <Card>
          <Table
            cols={[
              { label:"Código", render: r => <span style={{ fontWeight: r.type==="header"?800:600, color: r.type==="header"?T.accent:T.t1, paddingLeft: r.level*16 }}>{r.code}</span> },
              { label:"Nombre", render: r => <span style={{ fontWeight: r.type==="header"?800:r.type==="group"?600:400, textTransform: r.type==="header"?"uppercase":"none" }}>{r.name}</span> },
              { label:"Tipo", render: r => <Pill variant={r.type==="header"?"purple":r.type==="group"?"blue":"gray"}>{r.type==="header"?"Encabezado":r.type==="group"?"Grupo":"Detalle"}</Pill> },
              { label:"Naturaleza", render: r => r.nature ? <Pill variant={r.nature==="D"?"green":"amber"}>{r.nature==="D"?"Deudora":"Acreedora"}</Pill> : "—" },
              { label:"Saldo Actual", render: r => { const bal = r.type==="detail" ? accountBalance(r.code, ledger) : groupBalance(r.code, ledger); return bal !== 0 ? <span style={{ fontWeight:700, color: bal>=0?T.green:T.red }}>{fmt(bal)}</span> : <span style={{ color:T.t3 }}>—</span>; }, align:"right" },
            ]}
            rows={filtered}
            empty="No se encontraron cuentas"
            dense
          />
        </Card>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════
//  ESTADOS FINANCIEROS — Balance General + Estado de Resultados
// ════════════════════════════════════════════════════════════
function EstadosFinancieros({ journal, currentBranch, tc }) {
  const [activeTab, setActiveTab] = useState("er");
  const is = buildIncomeStatement(journal, currentBranch);
  const bs = buildBalanceSheet(journal, currentBranch);
  const branchLabel = currentBranch === "todas" ? "CONSOLIDADO — TODAS LAS SUCURSALES" : BRANCHES.find(b=>b.id===currentBranch)?.name.toUpperCase();

  const Row = ({ label, value, bold, indent, color, border }) => (
    <div style={{ display:"flex", justifyContent:"space-between", padding: bold ? "12px 0" : "8px 0",
      paddingLeft: indent ? 20 : 0, borderTop: border ? `1px solid ${T.border}` : "none",
      fontSize: bold ? 14 : 13, fontWeight: bold ? 700 : 400 }}>
      <span style={{ color: bold ? T.t1 : T.t2 }}>{label}</span>
      <span style={{ color: color || (bold ? T.t1 : T.t2), fontWeight: bold ? 700 : 600 }}>{fmt(value)}</span>
    </div>
  );

  return (
    <div>
      <PageHeader title="Estados Financieros" subtitle={branchLabel}>
        <Btn variant="secondary" size="sm">📄 PDF</Btn>
        <Btn variant="secondary" size="sm">📊 Excel</Btn>
      </PageHeader>
      <div style={{ padding:"0 28px" }}>
        <Tabs tabs={[{id:"er",label:"Estado de Resultados",icon:"📈"},{id:"bg",label:"Balance General",icon:"⚖️"}]} active={activeTab} onChange={setActiveTab} />

        {activeTab === "er" && (
          <Card style={{ maxWidth:680 }}>
            <div style={{ textAlign:"center", marginBottom:24 }}>
              <div style={{ fontSize:16, fontWeight:800 }}>PACA LOCA, S.A.</div>
              <div style={{ fontSize:13, color:T.t2, marginTop:2 }}>Estado de Resultados</div>
              <div style={{ fontSize:11, color:T.t3, marginTop:2 }}>{branchLabel} · Al {new Date().toLocaleDateString("es-NI",{day:"numeric",month:"long",year:"numeric"})}</div>
            </div>

            <Row label="Ventas" value={is.ventas} />
            <Row label="Costo de Ventas" value={-is.costoVentas} />
            <Row label="Utilidad Bruta" value={is.utilidadBruta} bold border color={T.green} />

            <div style={{ marginTop:16, marginBottom:8, fontSize:11, fontWeight:700, color:T.t3, textTransform:"uppercase", letterSpacing:"0.6px" }}>Gastos de Operación</div>
            <Row label="Gastos de Administración" value={is.gastosAdmin} indent />
            <Row label="Gastos de Venta" value={is.gastosVenta} indent />
            <Row label="Gastos Financieros" value={is.gastosFin} indent />
            <Row label="Otros Ingresos/Egresos" value={is.otrosEgr} indent />
            <Row label="Diferencial Cambiario" value={is.difCambiario} indent />
            <Row label="Total Gastos de Operación" value={is.totalGastosOp} bold border />

            <div style={{ marginTop:16, padding:20, background: is.utilidadOp >= 0 ? T.greenS : T.redS, borderRadius:12, border:`1px solid ${is.utilidadOp >= 0 ? T.green : T.red}44`, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <div>
                <div style={{ fontSize:12, color: is.utilidadOp >= 0 ? T.green : T.red, fontWeight:600, textTransform:"uppercase", letterSpacing:"0.6px" }}>Utilidad de Operación</div>
                <div style={{ fontSize:28, fontWeight:900, color: is.utilidadOp >= 0 ? T.green : T.red, letterSpacing:"-1px", marginTop:4 }}>{fmt(is.utilidadOp)}</div>
                <div style={{ fontSize:11, color:T.t3, marginTop:4 }}>US$ {(is.utilidadOp / tc).toLocaleString("es-NI",{maximumFractionDigits:2})}</div>
              </div>
              <div style={{ fontSize:36 }}>{is.utilidadOp >= 0 ? "📈" : "📉"}</div>
            </div>
            <div style={{ marginTop:16, fontSize:10, color:T.t3, textAlign:"center" }}>T/C referencial: C$ {tc} por US$1.00</div>
          </Card>
        )}

        {activeTab === "bg" && (
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20 }}>
            <Css>{`@media(max-width:900px){.bg-grid{grid-template-columns:1fr!important}}`}</Css>
            <Card>
              <div style={{ fontSize:13, fontWeight:800, color:T.accent, marginBottom:14, textTransform:"uppercase", letterSpacing:"0.6px" }}>ACTIVO</div>
              <Row label="Activo Circulante" value={bs.activoCirculante} indent />
              <Row label="Activo Fijo (neto)" value={bs.activoFijo} indent />
              <Row label="Activo Diferido" value={bs.activoDiferido} indent />
              <Row label="TOTAL ACTIVO" value={bs.totalActivo} bold border color={T.accent} />
            </Card>
            <Card>
              <div style={{ fontSize:13, fontWeight:800, color:T.red, marginBottom:14, textTransform:"uppercase", letterSpacing:"0.6px" }}>PASIVO</div>
              <Row label="Pasivo Circulante" value={bs.pasivoCirculante} indent />
              <Row label="Pasivo Fijo (LP)" value={bs.pasivoFijo} indent />
              <Row label="TOTAL PASIVO" value={bs.totalPasivo} bold border color={T.red} />

              <div style={{ fontSize:13, fontWeight:800, color:T.purple, marginBottom:14, marginTop:24, textTransform:"uppercase", letterSpacing:"0.6px" }}>CAPITAL CONTABLE</div>
              <Row label="Capital Social" value={bs.capitalSocial} indent />
              <Row label="Utilidad/Pérdida Acumulada" value={bs.utilidadAcum} indent />
              <Row label="Utilidad/Pérdida del Ejercicio" value={bs.utilidadEjercicio} indent />
              <Row label="TOTAL CAPITAL" value={bs.totalCapital} bold border color={T.purple} />

              <div style={{ marginTop:16, padding:14, background: Math.abs(bs.totalActivo - bs.totalPasivoCapital) < 1 ? T.greenS : T.redS, borderRadius:10, display:"flex", justifyContent:"space-between", fontWeight:800, fontSize:13 }}>
                <span>TOTAL PASIVO + CAPITAL</span>
                <span style={{ color: Math.abs(bs.totalActivo - bs.totalPasivoCapital) < 1 ? T.green : T.red }}>{fmt(bs.totalPasivoCapital)}</span>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════
//  SUCURSALES
// ════════════════════════════════════════════════════════════
function Sucursales({ journal, products, onNav, setCurrentBranch }) {
  const branchStats = BRANCHES.map(b => {
    const ledger = computeLedger(journal, b.id);
    const accCode = { bolonia:"4101-007", ciudadj:"4101-001", huembes:"4101-002", lindav:"4101-003", esteli:"4101-004", rex:"4101-005", ivanm:"4101-006" }[b.id];
    const ventas = accountBalance(accCode, ledger);
    const stockTotal = products.reduce((a,p) => a + (p.stockByBranch[b.id] || 0), 0);
    const stockValue = products.reduce((a,p) => a + (p.stockByBranch[b.id] || 0) * p.cost, 0);
    return { ...b, ventas, stockTotal, stockValue };
  }).sort((a,b) => b.ventas - a.ventas);

  const totalVentas = branchStats.reduce((a,b)=>a+b.ventas,0);

  return (
    <div>
      <PageHeader title="Sucursales" subtitle={`${BRANCHES.length} ubicaciones activas · Managua y Estelí`} />
      <div style={{ padding:"0 28px" }}>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16, marginBottom:24 }}>
          <StatCard icon="🏪" label="Total Sucursales" value={BRANCHES.length} color="blue" />
          <StatCard icon="💰" label="Ventas Consolidadas" value={fmtK(totalVentas)} color="green" />
          <StatCard icon="📦" label="Unidades en Stock" value={products.reduce((a,p)=>a+Object.values(p.stockByBranch).reduce((s,v)=>s+v,0),0)} color="cyan" />
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:16 }}>
          <Css>{`@media(max-width:900px){.branch-grid{grid-template-columns:1fr!important}}`}</Css>
          {branchStats.map((b,i) => (
            <Card key={b.id} style={{ border: b.isMain ? `1px solid ${T.green}44` : `1px solid ${T.border}` }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:16 }}>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <div style={{ width:42, height:42, borderRadius:11, background: b.isMain ? `linear-gradient(135deg,${T.green},${T.accent})` : `linear-gradient(135deg,${T.accent},${T.purple})`,
                    display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, fontWeight:800, color:"#fff" }}>{b.code}</div>
                  <div>
                    <div style={{ fontSize:15, fontWeight:700 }}>{b.name}</div>
                    <div style={{ fontSize:11, color:T.t3 }}>{b.city} {b.isMain && "· Casa Matriz"}</div>
                  </div>
                </div>
                {i===0 && <Pill variant="amber">🏆 #1 en ventas</Pill>}
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:14 }}>
                <div style={{ background:T.navy, borderRadius:9, padding:"10px 12px" }}>
                  <div style={{ fontSize:10, color:T.t3 }}>Ventas</div>
                  <div style={{ fontSize:14, fontWeight:700, color:T.green }}>{fmtK(b.ventas)}</div>
                </div>
                <div style={{ background:T.navy, borderRadius:9, padding:"10px 12px" }}>
                  <div style={{ fontSize:10, color:T.t3 }}>% del Total</div>
                  <div style={{ fontSize:14, fontWeight:700, color:T.accent }}>{pct(b.ventas,totalVentas)}%</div>
                </div>
                <div style={{ background:T.navy, borderRadius:9, padding:"10px 12px" }}>
                  <div style={{ fontSize:10, color:T.t3 }}>Stock</div>
                  <div style={{ fontSize:14, fontWeight:700, color:T.cyan }}>{b.stockTotal}u</div>
                </div>
              </div>
              <ProgressBar value={b.ventas} max={totalVentas} color={b.isMain ? T.green : T.accent} height={6} />
              <div style={{ display:"flex", gap:8, marginTop:14 }}>
                <Btn variant="secondary" size="sm" full onClick={() => { setCurrentBranch(b.id); onNav("inventario"); }}>📦 Inventario</Btn>
                <Btn variant="secondary" size="sm" full onClick={() => { setCurrentBranch(b.id); onNav("dashboard"); }}>📊 Ver Dashboard</Btn>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════
//  INVENTARIO MULTISUCURSAL
// ════════════════════════════════════════════════════════════
function Inventario({ products, addProduct, updateStock, currentBranch, showToast }) {
  const [showAdd, setShowAdd] = useState(false);
  const [showEdit, setShowEdit] = useState(null);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("Todos");
  const [form, setForm] = useState({ name:"", sku:"", cost:"", price:"", category:"Ropa Dama", minStock:"5", initialStock:"" });

  const getStock = (p) => currentBranch === "todas" ? Object.values(p.stockByBranch).reduce((a,s)=>a+s,0) : (p.stockByBranch[currentBranch] || 0);
  const lowStock = products.filter(p => { const s = getStock(p); return s > 0 && s <= p.minStock; });
  const noStock  = products.filter(p => getStock(p) === 0);
  const totalCostValue = products.reduce((a,p) => a + p.cost * getStock(p), 0);
  const totalSaleValue = products.reduce((a,p) => a + p.price * getStock(p), 0);

  const cats = ["Todos", ...PRODUCT_CATS];
  const filtered = products.filter(p => (p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase())) && (catFilter === "Todos" || p.category === catFilter));

  const handleAdd = () => {
    if (!form.name.trim() || !form.price) return;
    const stockByBranch = {};
    BRANCHES.forEach(b => stockByBranch[b.id] = b.id === currentBranch ? Number(form.initialStock)||0 : 0);
    if (currentBranch === "todas") BRANCHES.forEach(b => stockByBranch[b.id] = 0);
    addProduct({ id: genId(), name: form.name.trim(), sku: form.sku || `SKU-${Date.now()}`, cost: Number(form.cost)||0, price: Number(form.price), category: form.category, stockByBranch, sold: 0, minStock: Number(form.minStock)||5 });
    setForm({ name:"", sku:"", cost:"", price:"", category:"Ropa Dama", minStock:"5", initialStock:"" });
    setShowAdd(false);
    showToast("¡Producto agregado!");
  };

  return (
    <div>
      <PageHeader title="Inventario" subtitle={`${products.length} productos · ${currentBranch === "todas" ? "Vista consolidada" : BRANCHES.find(b=>b.id===currentBranch)?.name}`}>
        <Btn onClick={() => setShowAdd(true)}>+ Agregar Producto</Btn>
      </PageHeader>
      <div style={{ padding:"0 28px" }}>
        {noStock.length > 0 && <Alert variant="danger" icon="🚫"><strong>Sin stock:</strong> {noStock.map(p=>p.name).join(", ")}</Alert>}
        {lowStock.length > 0 && <Alert variant="warning" icon="⚠️"><strong>Stock bajo:</strong> {lowStock.map(p=>`${p.name} (${getStock(p)})`).join(", ")}</Alert>}

        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:16, marginBottom:24 }}>
          <StatCard icon="📦" label="Total Productos" value={products.length} color="blue" />
          <StatCard icon="⚠️" label="Stock Bajo/Sin Stock" value={lowStock.length+noStock.length} color="amber" />
          <StatCard icon="💎" label="Valor en Costo" value={fmtK(totalCostValue)} color="purple" />
          <StatCard icon="💰" label="Valor en Venta" value={fmtK(totalSaleValue)} color="green" />
        </div>

        <div style={{ display:"flex", gap:8, marginBottom:16, flexWrap:"wrap" }}>
          {cats.map(c => (
            <button key={c} onClick={() => setCatFilter(c)} style={{ padding:"6px 14px", borderRadius:8, fontSize:12, fontWeight:600,
              background: catFilter===c?T.accentS:T.card, border:`1px solid ${catFilter===c?T.accent:T.border}`, color: catFilter===c?T.accent:T.t2 }}>{c}</button>
          ))}
          <div style={{ marginLeft:"auto" }}><SearchInput value={search} onChange={setSearch} placeholder="Buscar producto..." /></div>
        </div>

        <Card>
          <Table
            cols={[
              { label:"Producto", render: r => <div><div style={{ fontWeight:600 }}>{r.name}</div><div style={{ fontSize:11, color:T.t3 }}>{r.sku}</div></div> },
              { label:"Categoría", render: r => <Pill variant="blue">{r.category}</Pill> },
              { label:"Costo", render: r => fmt(r.cost) },
              { label:"Precio", render: r => <span style={{ fontWeight:700 }}>{fmt(r.price)}</span> },
              { label:"Margen", render: r => <span style={{ color:T.green, fontWeight:700 }}>{(((r.price-r.cost)/r.price)*100).toFixed(0)}%</span> },
              { label: currentBranch === "todas" ? "Stock Total" : "Stock", render: r => {
                const s = getStock(r);
                return (
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <div style={{ width:8, height:8, borderRadius:"50%", background: s===0?T.red:s<=r.minStock?T.amber:T.green }} />
                    <span style={{ fontWeight:600 }}>{s}</span>
                    <Btn variant="ghost" size="sm" onClick={() => setShowEdit(r)} style={{ padding:"2px 6px", fontSize:10 }}>✏️</Btn>
                  </div>
                );
              }},
              { label:"Vendidos", render: r => <span style={{ color:T.t3 }}>{r.sold}</span> },
            ]}
            rows={filtered}
            empty="No se encontraron productos"
          />
        </Card>
      </div>

      {showAdd && (
        <Modal title="Agregar Producto" onClose={() => setShowAdd(false)}>
          <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
            <Input label="Nombre del Producto" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Ej: Blusa Casual Dama" />
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
              <Select label="Categoría" value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{PRODUCT_CATS.map(c=><option key={c}>{c}</option>)}</Select>
              <Input label="SKU / Código" value={form.sku} onChange={e=>setForm({...form,sku:e.target.value})} placeholder="SKU-001" />
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
              <Input label="Costo (C$)" type="number" min="0" value={form.cost} onChange={e=>setForm({...form,cost:e.target.value})} />
              <Input label="Precio de Venta (C$)" type="number" min="0" value={form.price} onChange={e=>setForm({...form,price:e.target.value})} />
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
              <Input label={`Stock Inicial ${currentBranch !== "todas" ? "(" + BRANCHES.find(b=>b.id===currentBranch)?.name + ")" : ""}`} type="number" min="0" value={form.initialStock} onChange={e=>setForm({...form,initialStock:e.target.value})} disabled={currentBranch==="todas"} hint={currentBranch==="todas" ? "Selecciona una sucursal específica para asignar stock inicial" : ""} />
              <Input label="Stock Mínimo" type="number" min="0" value={form.minStock} onChange={e=>setForm({...form,minStock:e.target.value})} />
            </div>
            <Btn full onClick={handleAdd}>✅ Guardar Producto</Btn>
          </div>
        </Modal>
      )}

      {showEdit && (
        <Modal title={`Stock por Sucursal — ${showEdit.name}`} onClose={() => setShowEdit(null)}>
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {BRANCHES.map(b => (
              <div key={b.id} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:12 }}>
                <span style={{ fontSize:13, flex:1 }}>{b.name}</span>
                <input type="number" min="0" defaultValue={showEdit.stockByBranch[b.id]} onBlur={e => updateStock(showEdit.id, b.id, Number(e.target.value))}
                  style={{ width:90, background:T.navy, border:`1px solid ${T.border}`, borderRadius:8, padding:"6px 10px", fontSize:13, color:T.t1 }} />
              </div>
            ))}
            <Btn full onClick={() => { setShowEdit(null); showToast("Stock actualizado"); }} style={{ marginTop:10 }}>✅ Listo</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════
//  PUNTO DE VENTA — Genera asientos contables automáticos
// ════════════════════════════════════════════════════════════
const BRANCH_SALES_ACCOUNT = { bolonia:"4101-007", ciudadj:"4101-001", huembes:"4101-002", lindav:"4101-003", esteli:"4101-004", rex:"4101-005", ivanm:"4101-006" };
const BRANCH_INVENTORY_ACCOUNT = { bolonia:"1105-001", ciudadj:"1105-002", huembes:"1105-003", lindav:"1105-004", rex:"1105-005", ivanm:"1105-006", esteli:"1105-007" };

function POS({ products, currentBranch, sellProduct, showToast, journalLength }) {
  const [cart, setCart] = useState([]);
  const [method, setMethod] = useState("Efectivo");
  const [search, setSearch] = useState("");
  const [receipt, setReceipt] = useState(null);
  const branch = currentBranch === "todas" ? "bolonia" : currentBranch;
  const branchName = BRANCHES.find(b=>b.id===branch)?.name;

  const filtered = products.filter(p => (p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase())) && (p.stockByBranch[branch] || 0) > 0);

  const subtotal = cart.reduce((a,i)=>a+i.price*i.qty,0);
  const costTotal = cart.reduce((a,i)=>a+i.cost*i.qty,0);

  const addToCart = (product) => {
    setCart(prev => {
      const ex = prev.find(i => i.id === product.id);
      const avail = product.stockByBranch[branch] || 0;
      if (ex) { if (ex.qty >= avail) { showToast("No hay más stock en esta sucursal"); return prev; } return prev.map(i => i.id===product.id?{...i,qty:i.qty+1}:i); }
      return [...prev, { ...product, qty: 1 }];
    });
  };
  const updateQty = (id, qty) => {
    if (qty < 1) { setCart(prev => prev.filter(i=>i.id!==id)); return; }
    const prod = products.find(p=>p.id===id);
    if (qty > (prod.stockByBranch[branch]||0)) { showToast("Sin stock suficiente"); return; }
    setCart(prev => prev.map(i=>i.id===id?{...i,qty}:i));
  };

  const handleSell = () => {
    if (cart.length === 0) return;
    const salesAcc = BRANCH_SALES_ACCOUNT[branch];
    const invAcc = BRANCH_INVENTORY_ACCOUNT[branch];
    const cashAcc = method === "Efectivo" ? "1101-003" : method === "Tarjeta" ? "1102-001" : method === "Transferencia" ? "1102-002" : "1104-001";

    // Asiento 1: Venta (Debe: Caja/Banco/CxC — Haber: Ventas)
    const saleEntry = { id: genId(), num: `CD-${String(journalLength+1).padStart(3,"0")}`, date: TODAY, ref: `Venta POS ${branchName}`,
      desc: `Venta de mercadería en ${branchName} — ${cart.length} producto(s)`, branch,
      lines: [{ account: cashAcc, debit: subtotal, credit: 0 }, { account: salesAcc, debit: 0, credit: subtotal }], posted: true };
    // Asiento 2: Costo de venta (Debe: Costo de Ventas — Haber: Inventario)
    const costEntry = { id: genId(), num: `CD-${String(journalLength+2).padStart(3,"0")}`, date: TODAY, ref: `Costo Venta ${branchName}`,
      desc: `Registrando costo de ventas — ${branchName}`, branch,
      lines: [{ account: "5101-001", debit: costTotal, credit: 0 }, { account: invAcc, debit: 0, credit: costTotal }], posted: true };

    sellProduct(cart, branch, [saleEntry, costEntry]);
    setReceipt({ items: [...cart], total: subtotal, method, branch: branchName, date: TODAY });
    setCart([]); setSearch("");
    showToast("✅ Venta completada — Asientos contables generados");
  };

  return (
    <div>
      <PageHeader title="Punto de Venta" subtitle={`Vendiendo desde: ${branchName}`} />

      {receipt && (
        <Modal title="🧾 Comprobante de Venta" onClose={() => setReceipt(null)}>
          <div style={{ textAlign:"center" }}>
            <div style={{ fontSize:40, marginBottom:8 }}>✅</div>
            <div style={{ fontSize:16, fontWeight:700 }}>¡Venta Exitosa!</div>
            <div style={{ fontSize:13, color:T.t3, marginBottom:20 }}>{receipt.branch} · {receipt.date}</div>
            <div style={{ background:T.navy, borderRadius:12, padding:16, textAlign:"left", marginBottom:16 }}>
              {receipt.items.map(i => (
                <div key={i.id} style={{ display:"flex", justifyContent:"space-between", marginBottom:8, fontSize:13 }}>
                  <span>{i.name} x{i.qty}</span><span style={{ fontWeight:700 }}>{fmt(i.price*i.qty)}</span>
                </div>
              ))}
              <div style={{ display:"flex", justifyContent:"space-between", fontSize:18, fontWeight:800, color:T.green, marginTop:12, paddingTop:12, borderTop:`1px solid ${T.border}` }}>
                <span>TOTAL</span><span>{fmt(receipt.total)}</span>
              </div>
            </div>
            <Alert variant="info" icon="📔">Se generaron 2 asientos contables automáticos (Venta + Costo de Ventas)</Alert>
            <Btn full onClick={() => setReceipt(null)}>Cerrar</Btn>
          </div>
        </Modal>
      )}

      <div style={{ display:"grid", gridTemplateColumns:"1fr 380px", gap:20, padding:"0 28px" }}>
        <Css>{`@media(max-width:900px){.pos-grid{grid-template-columns:1fr!important}}`}</Css>
        <div>
          <div style={{ marginBottom:16 }}><SearchInput value={search} onChange={setSearch} placeholder="Buscar producto o SKU..." /></div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(160px, 1fr))", gap:12 }}>
            {filtered.map(p => (
              <div key={p.id} onClick={() => addToCart(p)} style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:14, padding:16, cursor:"pointer" }}
                onMouseEnter={e=>{e.currentTarget.style.borderColor=T.accent;}} onMouseLeave={e=>{e.currentTarget.style.borderColor=T.border;}}>
                <div style={{ fontSize:26, marginBottom:8 }}>🛍️</div>
                <div style={{ fontSize:13, fontWeight:600, marginBottom:4 }}>{p.name}</div>
                <div style={{ fontSize:17, fontWeight:800, color:T.green }}>{fmt(p.price)}</div>
                <div style={{ fontSize:11, color:T.t3 }}>Stock: {p.stockByBranch[branch]||0}</div>
              </div>
            ))}
          </div>
        </div>

        <Card style={{ position:"sticky", top:20, height:"fit-content" }}>
          <SectionTitle title="🛒 Carrito" />
          {cart.length === 0 ? (
            <div style={{ textAlign:"center", padding:"32px 0", color:T.t3 }}><div style={{ fontSize:40, marginBottom:8 }}>🛒</div>Toca un producto para agregar</div>
          ) : (
            <div style={{ marginBottom:16 }}>
              {cart.map(item => (
                <div key={item.id} style={{ display:"flex", alignItems:"center", gap:8, padding:"8px 0", borderBottom:`1px solid ${T.border}55` }}>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:12, fontWeight:600, overflow:"hidden", whiteSpace:"nowrap", textOverflow:"ellipsis" }}>{item.name}</div>
                    <div style={{ fontSize:11, color:T.green }}>{fmt(item.price)} c/u</div>
                  </div>
                  <button onClick={()=>updateQty(item.id,item.qty-1)} style={{ width:24,height:24,borderRadius:6,background:T.navy,border:`1px solid ${T.border}` }}>−</button>
                  <span style={{ fontSize:13, fontWeight:700, minWidth:20, textAlign:"center" }}>{item.qty}</span>
                  <button onClick={()=>updateQty(item.id,item.qty+1)} style={{ width:24,height:24,borderRadius:6,background:T.navy,border:`1px solid ${T.border}` }}>+</button>
                  <div style={{ fontSize:13, fontWeight:700, minWidth:60, textAlign:"right" }}>{fmt(item.price*item.qty)}</div>
                </div>
              ))}
            </div>
          )}
          {cart.length > 0 && (
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              <Select label="Método de Pago" value={method} onChange={e=>setMethod(e.target.value)}>{PAYMENT_METHODS.map(m=><option key={m}>{m}</option>)}</Select>
              <div style={{ background:T.greenS, border:`1px solid ${T.green}44`, borderRadius:12, padding:16 }}>
                <div style={{ display:"flex", justifyContent:"space-between", fontSize:22, fontWeight:800, color:T.green }}><span>TOTAL</span><span>{fmt(subtotal)}</span></div>
              </div>
              <Btn full onClick={handleSell}>✅ Cobrar {fmt(subtotal)}</Btn>
              <Btn full variant="secondary" onClick={() => setCart([])}>🗑️ Cancelar</Btn>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════
//  VENTAS — Historial
// ════════════════════════════════════════════════════════════
function Ventas({ journal, currentBranch }) {
  const [search, setSearch] = useState("");
  const salesEntries = journal.filter(e => e.ref.startsWith("Venta POS") && (currentBranch==="todas"||e.branch===currentBranch))
    .filter(e => e.desc.toLowerCase().includes(search.toLowerCase())).sort((a,b)=>b.date.localeCompare(a.date));

  const totalVentas = salesEntries.reduce((a,e)=>a+e.lines.reduce((s,l)=>s+l.debit,0),0);
  const byMethodAcc = { "1101-003":"Efectivo", "1102-001":"Tarjeta", "1102-002":"Transferencia", "1104-001":"Crédito" };

  return (
    <div>
      <PageHeader title="Ventas" subtitle={`${salesEntries.length} transacciones registradas`} />
      <div style={{ padding:"0 28px" }}>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16, marginBottom:24 }}>
          <StatCard icon="💰" label="Total Vendido" value={fmtK(totalVentas)} color="green" />
          <StatCard icon="🛍️" label="Transacciones" value={salesEntries.length} color="blue" />
          <StatCard icon="🎫" label="Ticket Promedio" value={salesEntries.length ? fmt(totalVentas/salesEntries.length) : "C$0"} color="amber" />
        </div>
        <Card>
          <SectionTitle title="Historial de Ventas" action={<SearchInput value={search} onChange={setSearch} />} />
          <Table
            cols={[
              { label:"Fecha", key:"date", muted:true },
              { label:"Comprobante", key:"ref", bold:true },
              { label:"Sucursal", render: r => <BranchBadge branchId={r.branch} /> },
              { label:"Método", render: r => { const acc = r.lines.find(l=>l.debit>0)?.account; return <Pill variant="blue">{byMethodAcc[acc]||"Otro"}</Pill>; } },
              { label:"Total", render: r => <span style={{ color:T.green, fontWeight:700 }}>{fmt(r.lines.reduce((a,l)=>a+l.debit,0))}</span>, align:"right" },
            ]}
            rows={salesEntries}
            empty="No hay ventas registradas todavía"
          />
        </Card>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════
//  CLIENTES / CUENTAS POR COBRAR
// ════════════════════════════════════════════════════════════
function Clientes({ clients, addClient, showToast }) {
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ name:"", phone:"", branch:"bolonia", type:"Contado" });

  const totalPending = clients.reduce((a,c)=>a+c.pending,0);
  const totalBought = clients.reduce((a,c)=>a+c.totalBought,0);
  const filtered = clients.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));

  const handleSubmit = () => {
    if (!form.name.trim()) return;
    addClient({ id: genId(), name: form.name.trim(), phone: form.phone, email:"", branch: form.branch, totalBought:0, pending:0, type: form.type, visits:0 });
    setForm({ name:"", phone:"", branch:"bolonia", type:"Contado" });
    setShowModal(false);
    showToast("¡Cliente agregado!");
  };

  return (
    <div>
      <PageHeader title="Clientes / Cuentas por Cobrar" subtitle={`${clients.length} clientes registrados`}>
        <Btn onClick={() => setShowModal(true)}>+ Agregar Cliente</Btn>
      </PageHeader>
      <div style={{ padding:"0 28px" }}>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16, marginBottom:24 }}>
          <StatCard icon="👥" label="Total Clientes" value={clients.length} color="blue" />
          <StatCard icon="⏳" label="Cuentas por Cobrar (CxC)" value={fmt(totalPending)} color="red" />
          <StatCard icon="💰" label="Ventas Acumuladas" value={fmtK(totalBought)} color="green" />
        </div>
        <Card>
          <SectionTitle title="Base de Clientes" action={<SearchInput value={search} onChange={setSearch} />} />
          <Table
            cols={[
              { label:"Cliente", render: r => <div style={{ display:"flex", alignItems:"center", gap:10 }}><Avatar name={r.name} size={32} /><div><div style={{ fontWeight:600 }}>{r.name}</div><div style={{ fontSize:11, color:T.t3 }}>{r.phone||"—"}</div></div></div> },
              { label:"Sucursal", render: r => <BranchBadge branchId={r.branch} /> },
              { label:"Tipo", render: r => <Pill variant={r.type.includes("Crédito")?"amber":"green"}>{r.type}</Pill> },
              { label:"Total Comprado", render: r => <span style={{ color:T.green, fontWeight:700 }}>{fmt(r.totalBought)}</span>, align:"right" },
              { label:"Pendiente (CxC)", render: r => r.pending>0 ? <span style={{ color:T.red, fontWeight:700 }}>{fmt(r.pending)}</span> : <span style={{ color:T.t3 }}>—</span>, align:"right" },
              { label:"Estado", render: r => <Pill variant={r.pending>0?"red":"green"}>{r.pending>0?"⏳ Debe":"✅ Al día"}</Pill> },
            ]}
            rows={filtered}
            empty="No se encontraron clientes"
          />
        </Card>
      </div>
      {showModal && (
        <Modal title="Nuevo Cliente" onClose={() => setShowModal(false)}>
          <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
            <Input label="Nombre Completo" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Nombre del cliente" />
            <Input label="Teléfono" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="8888-0000" />
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
              <Select label="Sucursal" value={form.branch} onChange={e=>setForm({...form,branch:e.target.value})}>{BRANCHES.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</Select>
              <Select label="Tipo de Cliente" value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option>Contado</option><option>Crédito</option><option>Socio/Crédito</option></Select>
            </div>
            <Btn full onClick={handleSubmit}>✅ Guardar Cliente</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════
//  PROVEEDORES / CUENTAS POR PAGAR
// ════════════════════════════════════════════════════════════
function Proveedores({ suppliers, addSupplier, showToast }) {
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ name:"", phone:"", category:"Mercadería" });

  const totalDebt = suppliers.reduce((a,s)=>a+s.pending,0);
  const totalPaid = suppliers.reduce((a,s)=>a+s.totalBought,0);
  const filtered = suppliers.filter(s=>s.name.toLowerCase().includes(search.toLowerCase()));

  const handleSubmit = () => {
    if (!form.name.trim()) return;
    addSupplier({ id: genId(), name: form.name.trim(), phone: form.phone, category: form.category, totalBought:0, pending:0, code:"2101-XXX" });
    setForm({ name:"", phone:"", category:"Mercadería" });
    setShowModal(false);
    showToast("¡Proveedor agregado!");
  };

  return (
    <div>
      <PageHeader title="Proveedores / Cuentas por Pagar" subtitle={`${suppliers.length} proveedores activos`}>
        <Btn onClick={() => setShowModal(true)}>+ Agregar Proveedor</Btn>
      </PageHeader>
      <div style={{ padding:"0 28px" }}>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16, marginBottom:24 }}>
          <StatCard icon="🤝" label="Proveedores" value={suppliers.length} color="blue" />
          <StatCard icon="📤" label="Cuentas por Pagar (CxP)" value={fmt(totalDebt)} color="red" />
          <StatCard icon="💰" label="Total Comprado" value={fmtK(totalPaid)} color="green" />
        </div>
        <Card>
          <SectionTitle title="Lista de Proveedores" action={<SearchInput value={search} onChange={setSearch} />} />
          <Table
            cols={[
              { label:"Proveedor", render: r => <div><div style={{ fontWeight:600 }}>{r.name}</div><div style={{ fontSize:11, color:T.t3 }}>{r.code}</div></div> },
              { label:"Teléfono", render: r => <span style={{ color:T.t2 }}>{r.phone||"—"}</span> },
              { label:"Categoría", render: r => <Pill variant="blue">{r.category}</Pill> },
              { label:"Comprado", render: r => <span style={{ color:T.green, fontWeight:700 }}>{fmt(r.totalBought)}</span>, align:"right" },
              { label:"Pendiente (CxP)", render: r => r.pending>0 ? <span style={{ color:T.red, fontWeight:700 }}>{fmt(r.pending)}</span> : <span style={{ color:T.t3 }}>—</span>, align:"right" },
              { label:"Estado", render: r => <Pill variant={r.pending>0?"red":"green"}>{r.pending>0?"⚠️ Debe":"✅ Pagado"}</Pill> },
            ]}
            rows={filtered}
            empty="No hay proveedores registrados"
          />
        </Card>
      </div>
      {showModal && (
        <Modal title="Agregar Proveedor" onClose={() => setShowModal(false)}>
          <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
            <Input label="Nombre del Proveedor" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Distribuidora XYZ" />
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
              <Input label="Teléfono" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="2255-0000" />
              <Select label="Categoría" value={form.category} onChange={e=>setForm({...form,category:e.target.value})}><option>Mercadería</option><option>Importación</option><option>Servicios</option></Select>
            </div>
            <Btn full onClick={handleSubmit}>✅ Guardar Proveedor</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════
//  REPORTES
// ════════════════════════════════════════════════════════════
function Reportes({ journal, products, clients, suppliers, currentBranch }) {
  const [reportType, setReportType] = useState("ventas");
  const is = buildIncomeStatement(journal, currentBranch);
  const trial = buildTrialBalance(journal, currentBranch);

  const salesEntries = journal.filter(e => e.ref.startsWith("Venta POS") && (currentBranch==="todas"||e.branch===currentBranch));

  const kpis = [
    { label:"Ventas Totales", value: fmt(is.ventas), icon:"💰", c:T.green },
    { label:"Costo de Ventas", value: fmt(is.costoVentas), icon:"📦", c:T.amber },
    { label:"Utilidad Bruta", value: fmt(is.utilidadBruta), icon:"✨", c:T.cyan },
    { label:"Total Gastos Operación", value: fmt(is.totalGastosOp), icon:"📉", c:T.red },
    { label:"Clientes Activos", value: clients.length, icon:"👥", c:T.purple },
    { label:"Proveedores Activos", value: suppliers.length, icon:"🤝", c:T.accent },
  ];

  const reportData = {
    ventas: { title:"Reporte de Ventas", data: salesEntries, cols:[
      { label:"Fecha", key:"date", muted:true }, { label:"Comprobante", key:"ref" }, { label:"Sucursal", render:r=><BranchBadge branchId={r.branch}/> },
      { label:"Total", render:r=><span style={{color:T.green,fontWeight:700}}>{fmt(r.lines.reduce((a,l)=>a+l.debit,0))}</span>, align:"right" },
    ]},
    inventario: { title:"Reporte de Inventario", data: products, cols:[
      { label:"Producto", key:"name", bold:true }, { label:"SKU", key:"sku", muted:true }, { label:"Categoría", render:r=><Pill variant="blue">{r.category}</Pill> },
      { label:"Costo", render:r=>fmt(r.cost) }, { label:"Precio", render:r=>fmt(r.price) },
      { label:"Stock Total", render:r=>Object.values(r.stockByBranch).reduce((a,s)=>a+s,0) }, { label:"Vendidos", key:"sold" },
    ]},
    clientes: { title:"Reporte de Clientes (CxC)", data: clients, cols:[
      { label:"Cliente", render:r=><div style={{display:"flex",alignItems:"center",gap:8}}><Avatar name={r.name} size={26}/><span style={{fontWeight:600}}>{r.name}</span></div> },
      { label:"Sucursal", render:r=><BranchBadge branchId={r.branch}/> }, { label:"Comprado", render:r=>fmt(r.totalBought), align:"right" },
      { label:"Pendiente", render:r=>r.pending>0?<span style={{color:T.red}}>{fmt(r.pending)}</span>:"—", align:"right" },
    ]},
    proveedores: { title:"Reporte de Proveedores (CxP)", data: suppliers, cols:[
      { label:"Proveedor", key:"name", bold:true }, { label:"Categoría", render:r=><Pill variant="blue">{r.category}</Pill> },
      { label:"Comprado", render:r=>fmt(r.totalBought), align:"right" }, { label:"Pendiente", render:r=>r.pending>0?<span style={{color:T.red}}>{fmt(r.pending)}</span>:"—", align:"right" },
    ]},
    balanza: { title:"Balanza de Comprobación", data: trial, cols:[
      { label:"Código", key:"code", bold:true }, { label:"Cuenta", key:"name" },
      { label:"Debe", render:r=>r.debit>0?fmt(r.debit):"—", align:"right" }, { label:"Haber", render:r=>r.credit>0?fmt(r.credit):"—", align:"right" },
      { label:"Saldo", render:r=><span style={{fontWeight:700,color:r.balance>=0?T.green:T.red}}>{fmt(Math.abs(r.balance))}</span>, align:"right" },
    ]},
  };
  const current = reportData[reportType];

  return (
    <div>
      <PageHeader title="Reportes" subtitle="Análisis y exportación de datos contables">
        <Btn variant="secondary" size="sm">📊 Excel</Btn>
        <Btn variant="secondary" size="sm">📄 PDF</Btn>
        <Btn variant="secondary" size="sm">📋 CSV</Btn>
      </PageHeader>
      <div style={{ padding:"0 28px" }}>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16, marginBottom:24 }}>
          {kpis.map(k => (
            <div key={k.label} style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:14, padding:"16px 18px", display:"flex", alignItems:"center", gap:14 }}>
              <span style={{ fontSize:26 }}>{k.icon}</span>
              <div><div style={{ fontSize:11, color:T.t3, textTransform:"uppercase" }}>{k.label}</div><div style={{ fontSize:18, fontWeight:800, color:k.c }}>{k.value}</div></div>
            </div>
          ))}
        </div>

        <Card style={{ marginBottom:20 }}>
          <SectionTitle title="📈 Tendencia Financiera — 2026" />
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={MONTHLY_DATA}>
              <CartesianGrid strokeDasharray="3 3" stroke={T.border} />
              <XAxis dataKey="month" stroke={T.t3} tick={{fontSize:11}} />
              <YAxis stroke={T.t3} tick={{fontSize:11}} tickFormatter={v=>`${(v/1000000).toFixed(1)}M`} />
              <Tooltip formatter={v=>fmt(v)} contentStyle={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:10, fontSize:12 }} />
              <Legend wrapperStyle={{ fontSize:11 }} />
              <Line type="monotone" dataKey="ventas" stroke={T.accent} strokeWidth={2.5} name="Ventas" dot={{r:4}} />
              <Line type="monotone" dataKey="costos" stroke={T.amber} strokeWidth={2} name="Costos" dot={{r:3}} />
              <Line type="monotone" dataKey="gastos" stroke={T.red} strokeWidth={2} name="Gastos" dot={{r:3}} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <SectionTitle title={current.title} action={
            <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
              {Object.keys(reportData).map(k => (
                <button key={k} onClick={()=>setReportType(k)} style={{ padding:"6px 14px", borderRadius:8, fontSize:12, fontWeight:600,
                  background: reportType===k?T.accentS:T.navy, border:`1px solid ${reportType===k?T.accent:T.border}`, color: reportType===k?T.accent:T.t2 }}>
                  {k.charAt(0).toUpperCase()+k.slice(1)}
                </button>
              ))}
            </div>
          } />
          <Table cols={current.cols} rows={current.data} empty="Sin datos" />
        </Card>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════
//  IA & BUSINESS INSIGHTS
// ════════════════════════════════════════════════════════════
function IAInsights({ journal, products, clients, suppliers, currentBranch }) {
  const [loading, setLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState(null);
  const [question, setQuestion] = useState("");
  const [activeTab, setActiveTab] = useState("insights");

  const is = buildIncomeStatement(journal, currentBranch);
  const noStock = products.filter(p => Object.values(p.stockByBranch).every(s=>s===0));
  const lowStock = products.filter(p => Object.values(p.stockByBranch).some(s=>s>0 && s<=p.minStock));
  const topProd = [...products].sort((a,b)=>b.sold-a.sold).slice(0,3);
  const totalCxC = clients.reduce((a,c)=>a+c.pending,0);
  const totalCxP = suppliers.reduce((a,s)=>a+s.pending,0);

  const askAI = async () => {
    if (!question.trim()) return;
    setLoading(true); setAiResponse(null);
    try {
      const context = `Eres el asesor financiero de PACA LOCA, S.A., empresa con 7 sucursales en Nicaragua (tiendas de ropa y accesorios).
Datos actuales:
- Ventas del período: C$${is.ventas.toFixed(0)}
- Costo de ventas: C$${is.costoVentas.toFixed(0)}
- Utilidad bruta: C$${is.utilidadBruta.toFixed(0)}
- Utilidad de operación: C$${is.utilidadOp.toFixed(0)}
- Cuentas por cobrar: C$${totalCxC.toFixed(0)}
- Cuentas por pagar: C$${totalCxP.toFixed(0)}
- Productos sin stock: ${noStock.map(p=>p.name).join(", ")||"ninguno"}
- Productos más vendidos: ${topProd.map(p=>p.name).join(", ")}
Responde en español, conciso y orientado a acción. Máximo 250 palabras.`;
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ model:"claude-sonnet-4-6", max_tokens:1000, system: context, messages:[{role:"user",content:question}] }),
      });
      const data = await response.json();
      setAiResponse(data.content?.[0]?.text || "No se pudo obtener respuesta.");
    } catch (e) { setAiResponse("Error al conectar con el asistente."); }
    setLoading(false);
  };

  const insights = [
    { icon:"⚠️", title:"Stock Crítico", desc: noStock.length>0 ? `${noStock.map(p=>p.name).join(", ")} sin inventario en ninguna sucursal.` : "Todos los productos tienen stock disponible.", color: noStock.length>0?T.red:T.green },
    { icon:"📉", title:"Stock Bajo", desc: lowStock.length>0 ? `${lowStock.length} producto(s) están por debajo del mínimo configurado.` : "Niveles de stock saludables en todas las sucursales.", color: lowStock.length>0?T.amber:T.green },
    { icon:"💰", title:"Rentabilidad", desc: `Margen bruto actual: ${pct(is.utilidadBruta,is.ventas)}%. ${is.utilidadOp>=0?"El negocio es rentable este período.":"Los gastos superan la utilidad bruta — revisar gastos de operación."}`, color: is.utilidadOp>=0?T.green:T.red },
    { icon:"⏳", title:"Cobranza", desc: totalCxC>0 ? `C$${totalCxC.toFixed(0)} pendientes por cobrar. Prioriza gestión de cobro a clientes con saldo alto.` : "Sin cuentas por cobrar pendientes.", color: totalCxC>0?T.amber:T.green },
    { icon:"🏆", title:"Producto Líder", desc: `${topProd[0]?.name} es el producto más vendido. Considera aumentar stock en sucursales con mayor rotación.`, color:T.purple },
    { icon:"🏪", title:"Multisucursal", desc: "Bolonia (casa matriz) concentra la mayor parte de las ventas. Evalúa replicar sus prácticas en sucursales menores.", color:T.cyan },
  ];

  return (
    <div>
      <PageHeader title="IA & Business Insights" subtitle="Análisis inteligente impulsado por Claude AI"><Pill variant="purple">🧠 Powered by Claude AI</Pill></PageHeader>
      <div style={{ padding:"0 28px" }}>
        <Tabs tabs={[{id:"insights",label:"Insights",icon:"💡"},{id:"consultar",label:"Consultar IA",icon:"🤖"}]} active={activeTab} onChange={setActiveTab} />

        {activeTab === "insights" && (
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
            <Css>{`@media(max-width:768px){.ia-grid{grid-template-columns:1fr!important}}`}</Css>
            {insights.map((ins,i) => (
              <div key={i} className="slide-up" style={{ background:T.card, border:`1px solid ${ins.color}44`, borderRadius:16, padding:20 }}>
                <div style={{ display:"flex", gap:12 }}>
                  <div style={{ fontSize:26 }}>{ins.icon}</div>
                  <div><div style={{ fontSize:14, fontWeight:700, color:ins.color, marginBottom:6 }}>{ins.title}</div><div style={{ fontSize:13, color:T.t2, lineHeight:1.6 }}>{ins.desc}</div></div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "consultar" && (
          <Card>
            <SectionTitle title="🤖 Asistente IA — Consulta tu negocio" />
            <div style={{ display:"flex", gap:8, marginBottom:20 }}>
              <input value={question} onChange={e=>setQuestion(e.target.value)} onKeyDown={e=>e.key==="Enter"&&askAI()}
                placeholder="Ej: ¿Cómo está la rentabilidad de mis sucursales?" style={{ flex:1, background:T.navy, border:`1px solid ${T.border}`, borderRadius:12, padding:"14px 18px", fontSize:13, color:T.t1, outline:"none" }} />
              <Btn onClick={askAI} disabled={loading||!question.trim()} size="lg">{loading?"⏳":"🤖"} {loading?"Analizando...":"Consultar"}</Btn>
            </div>
            {aiResponse && !loading && (
              <div className="slide-up" style={{ background:T.accentS, border:`1px solid ${T.accent}44`, borderRadius:14, padding:20 }}>
                <div style={{ fontSize:13, fontWeight:700, color:T.accent, marginBottom:12 }}>🤖 Análisis del Asistente IA</div>
                <div style={{ fontSize:13, color:T.t1, lineHeight:1.8, whiteSpace:"pre-wrap" }}>{aiResponse}</div>
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════
//  METAS & KPIs
// ════════════════════════════════════════════════════════════
function Metas({ journal, currentBranch }) {
  const is = buildIncomeStatement(journal, currentBranch);
  const [goals] = useState([
    { id:1, title:"Meta de Ventas Mensual", target:4500000, current:is.ventas, icon:"📈" },
    { id:2, title:"Control de Gastos", target:2200000, current:is.totalGastosOp, icon:"📉", inverted:true },
    { id:3, title:"Utilidad Objetivo", target:1000000, current:Math.max(0,is.utilidadOp), icon:"✨" },
  ]);

  return (
    <div>
      <PageHeader title="Metas & KPIs" subtitle="Indicadores clave de desempeño empresarial" />
      <div style={{ padding:"0 28px" }}>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16, marginBottom:24 }}>
          {goals.map(g => {
            const p = Math.min(100, (g.current/g.target)*100);
            const c = g.inverted ? (p>100?T.red:T.green) : (p>=90?T.green:p>50?T.accent:T.amber);
            return (
              <Card key={g.id}>
                <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:14 }}>
                  <span style={{ fontSize:26 }}>{g.icon}</span><div style={{ fontWeight:700 }}>{g.title}</div>
                </div>
                <ProgressBar value={g.current} max={g.target} color={c} height={8} />
                <div style={{ display:"flex", justifyContent:"space-between", marginTop:8, fontSize:12 }}>
                  <span style={{ color:T.t3 }}>Actual: <strong style={{ color:c }}>{fmtK(g.current)}</strong></span>
                  <span style={{ color:T.t3 }}>Meta: {fmtK(g.target)}</span>
                </div>
              </Card>
            );
          })}
        </div>
        <Card>
          <SectionTitle title="📊 KPIs Empresariales" />
          <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:16 }}>
            {[
              { label:"Margen Bruto", value:`${pct(is.utilidadBruta,is.ventas)}%`, icon:"📐" },
              { label:"Margen Operativo", value:`${pct(is.utilidadOp,is.ventas)}%`, icon:"💹" },
              { label:"Ratio Gastos/Ventas", value:`${pct(is.totalGastosOp,is.ventas)}%`, icon:"⚖️" },
              { label:"Eficiencia de Costos", value:`${pct(is.costoVentas,is.ventas)}%`, icon:"🎯" },
            ].map(k => (
              <div key={k.label} style={{ background:T.navy, borderRadius:12, padding:16 }}>
                <div style={{ fontSize:20, marginBottom:6 }}>{k.icon}</div>
                <div style={{ fontSize:20, fontWeight:800, color:T.accent }}>{k.value}</div>
                <div style={{ fontSize:11, color:T.t3, marginTop:4 }}>{k.label}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════
//  CONFIGURACIÓN
// ════════════════════════════════════════════════════════════
function Configuracion({ tc, setTc, showToast }) {
  const [activeTab, setActiveTab] = useState("empresa");
  return (
    <div>
      <PageHeader title="Configuración" subtitle="Preferencias del sistema y la empresa" />
      <div style={{ padding:"0 28px" }}>
        <Tabs tabs={[{id:"empresa",label:"Empresa"},{id:"moneda",label:"Moneda y T/C"},{id:"usuarios",label:"Usuarios y Roles"},{id:"seguridad",label:"Seguridad"}]} active={activeTab} onChange={setActiveTab} />

        {activeTab === "empresa" && (
          <Card>
            <SectionTitle title="🏢 Datos de la Empresa" />
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
              <Input label="Razón Social" value="PACA LOCA, S.A." onChange={()=>{}} />
              <Input label="RUC" value="J0310000187878" onChange={()=>{}} />
              <Input label="Sucursales" value={`${BRANCHES.length} ubicaciones`} disabled onChange={()=>{}} />
              <Input label="Régimen Fiscal" value="Cuota Fija / Régimen General" onChange={()=>{}} />
            </div>
            <Btn style={{marginTop:16}} onClick={() => showToast("Configuración guardada")}>💾 Guardar Cambios</Btn>
          </Card>
        )}

        {activeTab === "moneda" && (
          <Card>
            <SectionTitle title="💱 Tipo de Cambio" />
            <Input label="Tipo de Cambio C$/US$" type="number" step="0.0001" value={tc} onChange={e=>setTc(Number(e.target.value))} hint="Usado para conversión en Estados Financieros" />
            <Btn style={{marginTop:16}} onClick={() => showToast("Tipo de cambio actualizado")}>💾 Actualizar T/C</Btn>
          </Card>
        )}

        {activeTab === "usuarios" && (
          <Card>
            <SectionTitle title="👤 Usuarios y Permisos" />
            {[
              { name:"Contador General", role:"Administrador Contable", perms:"Acceso total a contabilidad" },
              { name:"Gerente General", role:"Administrador", perms:"Acceso total al sistema" },
              { name:"Encargado de Sucursal", role:"Vendedor", perms:"POS, inventario de su sucursal" },
            ].map(u => (
              <div key={u.name} style={{ display:"flex", justifyContent:"space-between", padding:"14px 0", borderBottom:`1px solid ${T.border}55` }}>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}><Avatar name={u.name} size={32} /><div><div style={{ fontWeight:600, fontSize:13 }}>{u.name}</div><div style={{ fontSize:11, color:T.t3 }}>{u.perms}</div></div></div>
                <Pill variant="blue">{u.role}</Pill>
              </div>
            ))}
          </Card>
        )}

        {activeTab === "seguridad" && (
          <Card>
            <SectionTitle title="🔒 Seguridad" />
            <Alert variant="info" icon="🛡️">Autenticación JWT activa · Roles y permisos configurados · Datos aislados por empresa (multi-tenant)</Alert>
            {["Cambiar Contraseña","Verificación en 2 Pasos","Historial de Accesos","Respaldo de Base de Datos"].map(item => (
              <div key={item} style={{ display:"flex", justifyContent:"space-between", padding:"12px 0", borderBottom:`1px solid ${T.border}55` }}>
                <span style={{ fontSize:13 }}>{item}</span><Btn variant="secondary" size="sm">Gestionar</Btn>
              </div>
            ))}
          </Card>
        )}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════
//  STORE — Estado Global
// ════════════════════════════════════════════════════════════
function useStore() {
  const [products,  setProducts]  = useState(INIT_PRODUCTS);
  const [clients,   setClients]   = useState(INIT_CLIENTS);
  const [suppliers, setSuppliers] = useState(INIT_SUPPLIERS);
  const [journal,   setJournal]   = useState(buildInitialJournal());
  const [tc,         setTc]       = useState(TC_DEFAULT);
  const [toast,      setToastMsg] = useState(null);
  const [currentBranch, setCurrentBranch] = useState("todas");

  const showToast = useCallback((msg) => { setToastMsg(msg); setTimeout(() => setToastMsg(null), 3500); }, []);

  const addEntry = useCallback((entry) => setJournal(prev => [...prev, entry]), []);

  const addProduct = useCallback((p) => setProducts(prev => [...prev, p]), []);
  const addClient  = useCallback((c) => setClients(prev => [...prev, c]), []);
  const addSupplier= useCallback((s) => setSuppliers(prev => [...prev, s]), []);

  const updateStock = useCallback((productId, branchId, newStock) => {
    setProducts(prev => prev.map(p => p.id === productId ? { ...p, stockByBranch: { ...p.stockByBranch, [branchId]: newStock } } : p));
  }, []);

  // Venta desde POS: descuenta stock, suma "sold", agrega asientos contables generados
  const sellProduct = useCallback((cartItems, branch, entries) => {
    setProducts(prev => prev.map(p => {
      const item = cartItems.find(i => i.id === p.id);
      if (!item) return p;
      return { ...p, stockByBranch: { ...p.stockByBranch, [branch]: (p.stockByBranch[branch]||0) - item.qty }, sold: p.sold + item.qty };
    }));
    setJournal(prev => [...prev, ...entries]);
  }, []);

  return { products, clients, suppliers, journal, tc, setTc, toast, showToast, currentBranch, setCurrentBranch,
    addEntry, addProduct, addClient, addSupplier, updateStock, sellProduct };
}

// ════════════════════════════════════════════════════════════
//  APP ROOT
// ════════════════════════════════════════════════════════════
export default function App() {
  const [page, setPage] = useState("dashboard");
  const store = useStore();
  const { toast } = store;

  const shared = { ...store, onNav: setPage, journalLength: store.journal.length };

  const pages = {
    dashboard:   <Dashboard            {...shared} />,
    pos:         <POS                  {...shared} />,
    ventas:      <Ventas               {...shared} />,
    inventario:  <Inventario           {...shared} />,
    sucursales:  <Sucursales           {...shared} />,
    diario:      <LibroDiario          {...shared} />,
    mayor:       <LibroMayor           {...shared} />,
    balanza:     <BalanzaComprobacion  {...shared} />,
    catalogo:    <CatalogoCuentas      {...shared} />,
    estados:     <EstadosFinancieros   {...shared} />,
    clientes:    <Clientes             {...shared} />,
    proveedores: <Proveedores          {...shared} />,
    reportes:    <Reportes             {...shared} />,
    ia:          <IAInsights           {...shared} />,
    metas:       <Metas                {...shared} />,
    config:      <Configuracion        {...shared} />,
  };

  return (
    <>
      <Css>{GLOBAL_CSS}</Css>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
        @media(max-width:768px) { .desktop-sidebar { display:none!important; } .main-content { margin-left:0!important; padding-bottom:72px!important; } }
      `}</style>
      <div style={{ display:"flex", minHeight:"100vh", background:T.navy }}>
        <div className="desktop-sidebar">
          <Sidebar active={page} onNav={setPage} products={store.products} currentBranch={store.currentBranch} setCurrentBranch={store.setCurrentBranch} />
        </div>
        <main className="main-content" style={{ marginLeft:230, flex:1, minHeight:"100vh", overflowX:"hidden" }}>
          <div className="slide-up" key={page}>{pages[page] || pages.dashboard}</div>
        </main>
      </div>
      <MobileNav active={page} onNav={setPage} />
      {toast && <Toast message={toast} onClose={() => {}} />}
    </>
  );
}