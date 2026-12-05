/* StyleCore PLM — seed data: realistic fashion/garment development data */
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

const DAY = 24 * 3600 * 1000;
const now = Date.now();
const d = (offsetDays) => new Date(now + offsetDays * DAY);

async function main() {
  // wipe in dependency order (safe to re-run)
  await prisma.attachment.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.boardItem.deleteMany();
  await prisma.board.deleteMany();
  await prisma.packagingProof.deleteMany();
  await prisma.packagingItem.deleteMany();
  await prisma.materialOrder.deleteMany();
  await prisma.currencyRate.deleteMany();
  await prisma.userPreference.deleteMany();
  await prisma.workflowTemplate.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.sampleMeasurement.deleteMany();
  await prisma.changeRequest.deleteMany();
  await prisma.measurement.deleteMany();
  await prisma.techPack.deleteMany();
  await prisma.milestone.deleteMany();
  await prisma.sample.deleteMany();
  await prisma.versionHistory.deleteMany();
  await prisma.approval.deleteMany();
  await prisma.rfqQuote.deleteMany();
  await prisma.rfq.deleteMany();
  await prisma.costScenario.deleteMany();
  await prisma.qualityItem.deleteMany();
  await prisma.wipUpdate.deleteMany();
  await prisma.purchaseOrder.deleteMany();
  await prisma.linePlan.deleteMany();
  await prisma.variant.deleteMany();
  await prisma.styleColor.deleteMany();
  await prisma.styleSize.deleteMany();
  await prisma.bomLine.deleteMany();
  await prisma.style.deleteMany();
  await prisma.material.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();

  const pw = (plain) => bcrypt.hashSync(plain, 10);

  const demoOrg = await prisma.organization.create({
    data: {
      name: "StyleCore Demo Co", slug: "stylecore-demo", plan: "ENTERPRISE",
      brandColor: "#4f46e5", timezone: "Asia/Jakarta",
      industry: "Fashion brand & garment development", country: "Indonesia",
      website: "https://github.com/cumis1324/stylecore-plm",
    },
  });

  const DEFAULT_PERMISSIONS = {
    ADMIN: { STYLES: "EDIT", MATERIALS: "EDIT", SAMPLES: "EDIT", SUPPLIERS: "EDIT", ORDERS: "EDIT", QUALITY: "EDIT", BOARDS: "EDIT", REPORTS: "EDIT", SETTINGS: "EDIT", CHANGE_REQUESTS: "EDIT" },
    MERCHANDISER: { STYLES: "EDIT", MATERIALS: "EDIT", SAMPLES: "EDIT", SUPPLIERS: "EDIT", ORDERS: "EDIT", QUALITY: "EDIT", BOARDS: "EDIT", REPORTS: "VIEW", SETTINGS: "VIEW", CHANGE_REQUESTS: "EDIT" },
    DESIGNER: { STYLES: "EDIT", MATERIALS: "VIEW", SAMPLES: "EDIT", SUPPLIERS: "VIEW", ORDERS: "VIEW", QUALITY: "EDIT", BOARDS: "EDIT", REPORTS: "VIEW", SETTINGS: "VIEW", CHANGE_REQUESTS: "VIEW" },
    SUPPLIER: { STYLES: "NONE", MATERIALS: "NONE", SAMPLES: "NONE", SUPPLIERS: "NONE", ORDERS: "NONE", QUALITY: "NONE", BOARDS: "NONE", REPORTS: "NONE", SETTINGS: "NONE", CHANGE_REQUESTS: "NONE" },
  };
  async function seedPermissions(orgId) {
    for (const [role, modules] of Object.entries(DEFAULT_PERMISSIONS)) {
      for (const [module, level] of Object.entries(modules)) {
        await prisma.rolePermission.create({ data: { orgId, role, module, level } });
      }
    }
  }
  await seedPermissions(demoOrg.id);

  const admin = await prisma.user.create({
    data: { orgId: demoOrg.id, name: "Ava Prameswari", email: "admin@stylecore.demo", password: pw("admin123"), role: "ADMIN" },
  });
  const merch = await prisma.user.create({
    data: { orgId: demoOrg.id, name: "Marco Chen", email: "merch@stylecore.demo", password: pw("merch123"), role: "MERCHANDISER" },
  });
  const designer = await prisma.user.create({
    data: { orgId: demoOrg.id, name: "Lena Vogt", email: "design@stylecore.demo", password: pw("design123"), role: "DESIGNER" },
  });
  const supplierUser = await prisma.user.create({
    data: { orgId: demoOrg.id, name: "Ravi Patel", email: "supplier@stylecore.demo", password: pw("supplier123"), role: "SUPPLIER" },
  });

  const supJakarta = await prisma.supplier.create({
    data: {
      orgId: demoOrg.id, name: "PT Garment Indo Prima", country: "Indonesia", contactName: "Budi Santoso",
      contactEmail: "budi@garmentindoprima.co.id", phone: "+62 21 555 0142", rating: 4.5,
      notes: "Main CMT partner for dresses and shirting. MOQ 300 pcs/style.",
    },
  });
  const supDhaka = await prisma.supplier.create({
    data: {
      orgId: demoOrg.id, name: "Dhaka Knit Composite Ltd", country: "Bangladesh", contactName: "Farhana Rahman",
      contactEmail: "farhana@dhakaknit.com.bd", phone: "+880 2 881 2233", rating: 4.2,
      notes: "Knitwear specialist, GOTS-certified yarns available.",
    },
  });
  const supShenzhen = await prisma.supplier.create({
    data: {
      orgId: demoOrg.id, name: "Shenzhen Bright Trims Co.", country: "China", contactName: "Li Wei",
      contactEmail: "liwei@brighttrims.cn", phone: "+86 755 8890 1122", rating: 4.0,
      notes: "Buttons, zippers and labels. Fast sampling, 5-day trim lead time.",
    },
  });
  const supIstanbul = await prisma.supplier.create({
    data: {
      orgId: demoOrg.id, name: "Istanbul Denim Works", country: "Turkey", contactName: "Elif Yilmaz",
      contactEmail: "elif@istanbuldenim.com.tr", phone: "+90 212 456 7788", rating: 4.8,
      notes: "Premium denim mill and laundry. Laser + ozone wash capability.",
    },
  });

  // link the supplier-role demo user to PT Garment Indo Prima (vendor portal)
  await prisma.user.update({ where: { id: supplierUser.id }, data: { supplierId: supJakarta.id } });

  const materialsData = [
    { code: "FAB-1001", name: "Silk Crepe de Chine 16mm", type: "Fabric", composition: "100% Silk", color: "Ivory", unit: "m", unitPrice: 18.5, supplierId: supJakarta.id },
    { code: "FAB-1002", name: "Organic Cotton Poplin", type: "Fabric", composition: "100% Organic Cotton", color: "White", unit: "m", unitPrice: 4.2, supplierId: supJakarta.id },
    { code: "FAB-1003", name: "Merino Wool Jersey 220gsm", type: "Fabric", composition: "100% Merino Wool", color: "Charcoal", unit: "m", unitPrice: 12.75, supplierId: supDhaka.id },
    { code: "FAB-1004", name: "Stretch Denim 11oz", type: "Fabric", composition: "98% Cotton, 2% Elastane", color: "Indigo", unit: "m", unitPrice: 6.9, supplierId: supIstanbul.id },
    { code: "FAB-1005", name: "Recycled Poly Ripstop", type: "Fabric", composition: "100% Recycled Polyester", color: "Sage", unit: "m", unitPrice: 5.4, supplierId: supDhaka.id },
    { code: "FAB-1006", name: "Italian Wool Twill", type: "Fabric", composition: "96% Wool, 4% Elastane", color: "Navy", unit: "m", unitPrice: 21.3, supplierId: supIstanbul.id },
    { code: "FAB-1007", name: "Cotton-Modal Rib Knit", type: "Fabric", composition: "55% Cotton, 45% Modal", color: "Heather Grey", unit: "m", unitPrice: 3.85, supplierId: supDhaka.id },
    { code: "FAB-1008", name: "Cupro Lining", type: "Fabric", composition: "100% Cupro", color: "Black", unit: "m", unitPrice: 7.6, supplierId: supJakarta.id },
    { code: "TRM-2001", name: "Mother-of-Pearl Button 11mm", type: "Trim", composition: "Natural Shell", color: "Natural", unit: "pcs", unitPrice: 0.18, supplierId: supShenzhen.id },
    { code: "TRM-2002", name: "YKK Concealed Zipper 55cm", type: "Trim", composition: "Polyester / Metal Teeth", color: "Black", unit: "pcs", unitPrice: 0.85, supplierId: supShenzhen.id },
    { code: "TRM-2003", name: "Elastic Waistband 3cm", type: "Trim", composition: "70% Nylon, 30% Rubber", color: "Black", unit: "m", unitPrice: 0.45, supplierId: supShenzhen.id },
    { code: "LBL-3001", name: "Woven Main Label — ATELIER NOIR", type: "Label", composition: "Recycled Polyester Damask", color: "Black/White", unit: "pcs", unitPrice: 0.12, supplierId: supShenzhen.id },
    { code: "PKG-4001", name: "Recycled Polybag with Warning Print", type: "Packaging", composition: "100% Recycled LDPE", color: "Clear", unit: "pcs", unitPrice: 0.09, supplierId: supJakarta.id },
    { code: "TRM-2004", name: "Metal Snap Button 15mm Antique Brass", type: "Trim", composition: "Brass", color: "Antique Brass", unit: "pcs", unitPrice: 0.22, supplierId: supShenzhen.id },
  ];
  const sustainabilityByCode = {
    "FAB-1001": { sustainabilityScore: 62, certifications: "OEKO-TEX Standard 100", carbonFactor: 8.4 },
    "FAB-1002": { sustainabilityScore: 88, certifications: "GOTS", carbonFactor: 2.1 },
    "FAB-1003": { sustainabilityScore: 74, certifications: "RWS", carbonFactor: 5.6 },
    "FAB-1004": { sustainabilityScore: 55, certifications: "", carbonFactor: 3.9 },
    "FAB-1005": { sustainabilityScore: 92, certifications: "GRS", carbonFactor: 1.8 },
    "FAB-1006": { sustainabilityScore: 68, certifications: "RWS", carbonFactor: 6.2 },
    "FAB-1007": { sustainabilityScore: 71, certifications: "", carbonFactor: 2.4 },
    "FAB-1008": { sustainabilityScore: 78, certifications: "", carbonFactor: 3.1 },
    "TRM-2001": { sustainabilityScore: 85, certifications: "Natural shell, FSC buttons program", carbonFactor: 0.05 },
    "TRM-2002": { sustainabilityScore: 40, certifications: "", carbonFactor: 0.08 },
    "TRM-2003": { sustainabilityScore: 35, certifications: "", carbonFactor: 0.12 },
    "LBL-3001": { sustainabilityScore: 80, certifications: "GRS", carbonFactor: 0.01 },
    "PKG-4001": { sustainabilityScore: 90, certifications: "GRS", carbonFactor: 0.02 },
    "TRM-2004": { sustainabilityScore: 45, certifications: "", carbonFactor: 0.06 },
  };
  const materials = {};
  for (const m of materialsData) {
    materials[m.code] = await prisma.material.create({ data: { ...m, ...(sustainabilityByCode[m.code] ?? {}), orgId: demoOrg.id } });
  }

  const stylesData = [
    { styleNumber: "AN-2601", name: "Bias-Cut Silk Slip Dress", brand: "ATELIER NOIR", season: "SS26", category: "Dresses", status: "SAMPLE", targetPrice: 129, laborCost: 9.5, overheadCost: 4.2, targetDate: d(45), description: "Bias-cut midi slip dress in silk crepe with adjustable straps and side slit. Hero piece for SS26 drop 1." },
    { styleNumber: "AN-2602", name: "Double-Breasted Wool Blazer", brand: "ATELIER NOIR", season: "AW26", category: "Tailoring", status: "COSTING", targetPrice: 249, laborCost: 22, overheadCost: 8.5, targetDate: d(80), description: "Structured double-breasted blazer, half-canvas construction, cupro lining, horn-look buttons." },
    { styleNumber: "SB-2603", name: "Essential Organic Poplin Shirt", brand: "STUDIO BASICS", season: "SS26", category: "Shirting", status: "PRODUCTION", targetPrice: 69, laborCost: 5.8, overheadCost: 2.4, targetDate: d(20), actualDate: null, description: "Core-range relaxed poplin shirt with mother-of-pearl buttons. Replenishment style, 3 colorways." },
    { styleNumber: "NL-2604", name: "Merino Crew-Neck Sweater", brand: "NORDLYS", season: "AW26", category: "Knitwear", status: "DEVELOPMENT", targetPrice: 119, laborCost: 11, overheadCost: 4.8, targetDate: d(95), description: "Fully-fashioned 14gg merino crew neck. Saddle shoulder, ribbed cuffs and hem." },
    { styleNumber: "NL-2605", name: "Wide-Leg Stretch Jean", brand: "NORDLYS", season: "SS26", category: "Denim", status: "SAMPLE", targetPrice: 99, laborCost: 8.4, overheadCost: 3.6, targetDate: d(38), description: "High-rise wide-leg jean in 11oz stretch denim, ozone stone wash, antique brass hardware." },
    { styleNumber: "SB-2606", name: "Ripstop Utility Parka", brand: "STUDIO BASICS", season: "AW26", category: "Outerwear", status: "CONCEPT", targetPrice: 179, laborCost: 16.5, overheadCost: 6.9, targetDate: d(120), description: "Unlined utility parka in recycled ripstop with snap placket and drawstring waist. Concept approved, awaiting fabric booking." },
    { styleNumber: "SB-2607", name: "Modal Rib Tank Top", brand: "STUDIO BASICS", season: "SS26", category: "Activewear", status: "COMPLETED", targetPrice: 39, laborCost: 3.1, overheadCost: 1.3, targetDate: d(-30), actualDate: d(-28), description: "Core rib tank, cotton-modal with bound neckline. Completed and handed over to production planning." },
    { styleNumber: "AN-2608", name: "Pleated Cupro Midi Skirt", brand: "ATELIER NOIR", season: "SS26", category: "Dresses", status: "DEVELOPMENT", targetPrice: 109, laborCost: 7.9, overheadCost: 3.2, targetDate: d(60), description: "Knife-pleated midi skirt in fluid cupro with elasticated back waistband." },
    { styleNumber: "NL-2609", name: "Quilted Ripstop Gilet", brand: "NORDLYS", season: "AW26", category: "Outerwear", status: "COSTING", targetPrice: 139, laborCost: 12.6, overheadCost: 5.1, targetDate: d(88), description: "Lightweight quilted gilet, recycled fill, two-way zip. Costing round 2 with two factories." },
  ];
  const styles = {};
  for (const s of stylesData) {
    styles[s.styleNumber] = await prisma.style.create({ data: { ...s, orgId: demoOrg.id } });
  }

  const bom = [
    ["AN-2601", [["FAB-1001", "Shell", 2.4], ["TRM-2002", "Back closure", 1], ["LBL-3001", "Neck", 1], ["PKG-4001", "Packing", 1]]],
    ["AN-2602", [["FAB-1006", "Shell", 2.1], ["FAB-1008", "Lining", 1.6], ["TRM-2001", "Front buttons", 8], ["LBL-3001", "Neck", 1], ["PKG-4001", "Packing", 1]]],
    ["SB-2603", [["FAB-1002", "Shell", 1.9], ["TRM-2001", "Front + cuffs", 9], ["LBL-3001", "Neck", 1], ["PKG-4001", "Packing", 1]]],
    ["NL-2604", [["FAB-1003", "Body", 1.4], ["LBL-3001", "Neck", 1], ["PKG-4001", "Packing", 1]]],
    ["NL-2605", [["FAB-1004", "Shell", 1.8], ["TRM-2004", "Waist + fly", 5], ["TRM-2002", "Fly zipper", 1], ["LBL-3001", "Waistband", 1], ["PKG-4001", "Packing", 1]]],
    ["SB-2606", [["FAB-1005", "Shell", 2.9], ["TRM-2004", "Placket", 7], ["TRM-2003", "Waist channel", 1.1], ["LBL-3001", "Neck", 1], ["PKG-4001", "Packing", 1]]],
    ["SB-2607", [["FAB-1007", "Body", 0.9], ["LBL-3001", "Side seam", 1], ["PKG-4001", "Packing", 1]]],
    ["AN-2608", [["FAB-1008", "Shell", 2.2], ["TRM-2003", "Back waistband", 0.7], ["TRM-2002", "Side closure", 1], ["LBL-3001", "Waistband", 1], ["PKG-4001", "Packing", 1]]],
    ["NL-2609", [["FAB-1005", "Shell", 1.7], ["TRM-2002", "Front zip", 1], ["LBL-3001", "Neck", 1], ["PKG-4001", "Packing", 1]]],
  ];
  for (const [styleNo, lines] of bom) {
    for (const [code, placement, qty] of lines) {
      const mat = materials[code];
      await prisma.bomLine.create({
        data: {
          styleId: styles[styleNo].id, materialId: mat.id, placement,
          quantity: qty, unit: mat.unit, unitPrice: mat.unitPrice, notes: "",
        },
      });
    }
  }

  const samplesData = [
    ["AN-2601", "PROTO", "APPROVED", supJakarta.id, "M", -40, "Proto approved. Silk drapes well; proceed to fit sample with adjusted strap length (-1cm)."],
    ["AN-2601", "FIT", "RECEIVED", supJakarta.id, "M", 3, "Fit sample received 2 days early. Fitting scheduled with Lena this week."],
    ["AN-2602", "PROTO", "IN_PRODUCTION", supJakarta.id, "M", 12, ""],
    ["SB-2603", "PP", "APPROVED", supJakarta.id, "M", -15, "PP approved for bulk. Button placement confirmed, no changes."],
    ["SB-2603", "SMS", "SHIPPED", supJakarta.id, "M", 6, ""],
    ["NL-2604", "PROTO", "REQUESTED", supDhaka.id, "M", 18, ""],
    ["NL-2605", "FIT", "REJECTED", supIstanbul.id, "32", -6, "Fit rejected: rise is 1.5cm too high and leg opening too narrow. Revise pattern and resubmit."],
    ["NL-2605", "PROTO", "APPROVED", supIstanbul.id, "32", -35, "Proto approved for wash and silhouette."],
    ["AN-2608", "PROTO", "IN_PRODUCTION", supJakarta.id, "M", 9, ""],
    ["NL-2609", "PROTO", "SHIPPED", supDhaka.id, "M", 2, ""],
  ];
  for (const [styleNo, type, status, supplierId, size, dueOffset, fitting] of samplesData) {
    await prisma.sample.create({
      data: {
        styleId: styles[styleNo].id, type, status, supplierId, size,
        quantity: type === "SMS" ? 12 : 2,
        requestedAt: d(dueOffset - 21), dueDate: d(dueOffset),
        fittingComments: fitting,
      },
    });
  }

  const milestoneSets = [
    ["AN-2601", [["Design brief approved", -50, "DONE"], ["Proto sample approved", -38, "DONE"], ["Fit sample fitting", 2, "IN_PROGRESS"], ["PP sample approval", 24, "PENDING"], ["Bulk fabric booking", 30, "PENDING"], ["Ex-factory", 45, "PENDING"]]],
    ["AN-2602", [["Tech pack issued", -20, "DONE"], ["Proto sample due", 12, "IN_PROGRESS"], ["Costing round 2", -4, "IN_PROGRESS"], ["PP sample approval", 55, "PENDING"], ["Ex-factory", 80, "PENDING"]]],
    ["SB-2603", [["PP approved", -15, "DONE"], ["Bulk production start", -8, "DONE"], ["Inline inspection", -2, "IN_PROGRESS"], ["Final inspection", 14, "PENDING"], ["Ex-factory", 20, "PENDING"]]],
    ["NL-2604", [["Yarn booking", -6, "IN_PROGRESS"], ["Proto sample due", 18, "PENDING"], ["Fit sample due", 48, "PENDING"], ["Ex-factory", 95, "PENDING"]]],
    ["NL-2605", [["Proto approved", -35, "DONE"], ["Fit sample revision", -3, "IN_PROGRESS"], ["Wash approval", 10, "PENDING"], ["PP sample approval", 28, "PENDING"], ["Ex-factory", 38, "PENDING"]]],
    ["SB-2606", [["Concept review", -5, "DONE"], ["Fabric selection", 14, "PENDING"], ["Tech pack issue", 30, "PENDING"], ["Proto sample due", 65, "PENDING"]]],
    ["SB-2607", [["PP approved", -45, "DONE"], ["Bulk production", -35, "DONE"], ["Ex-factory", -28, "DONE"]]],
    ["AN-2608", [["Tech pack issued", -12, "DONE"], ["Proto sample due", 9, "IN_PROGRESS"], ["Fit sample due", 35, "PENDING"], ["Ex-factory", 60, "PENDING"]]],
    ["NL-2609", [["Proto sample due", 2, "IN_PROGRESS"], ["Costing round 2", -7, "IN_PROGRESS"], ["PP sample approval", 50, "PENDING"], ["Ex-factory", 88, "PENDING"]]],
  ];
  for (const [styleNo, list] of milestoneSets) {
    for (const [name, offset, status] of list) {
      await prisma.milestone.create({
        data: {
          styleId: styles[styleNo].id, name, dueDate: d(offset), status,
          completedAt: status === "DONE" ? d(offset) : null,
        },
      });
    }
  }

  // Tech packs for the two most developed styles
  const tp1 = await prisma.techPack.create({
    data: {
      styleId: styles["AN-2601"].id,
      construction: "Bias cut on 45°, French seams throughout, adjustable sliders on straps, invisible zip at left side seam. Hem: baby hem 0.5cm.",
      careInstructions: "Dry clean only. Cool iron on reverse. Store folded, do not hang (bias will grow).",
    },
  });
  const tp2 = await prisma.techPack.create({
    data: {
      styleId: styles["SB-2603"].id,
      construction: "Single-needle tailoring, fused front placket, felled side seams, corozo-look MOP buttons, spare button sewn into side seam label.",
      careInstructions: "Machine wash cold, gentle cycle. Tumble dry low. Warm iron.",
    },
  });
  const measurements = [
    [tp1.id, [["Bust (size M)", "86", "88", "90", "±0.5"], ["Waist", "68", "70", "72", "±0.5"], ["Hip", "92", "94", "96", "±0.5"], ["Body length (HPS)", "118", "120", "122", "±1.0"], ["Strap length", "34", "35", "36", "±0.5"]]],
    [tp2.id, [["Chest (buttoned)", "102", "106", "110", "±0.5"], ["Shoulder", "44", "45.5", "47", "±0.3"], ["Sleeve length", "62", "63.5", "65", "±0.5"], ["Body length", "72", "74", "76", "±0.7"], ["Cuff circumference", "23", "24", "25", "±0.3"]]],
  ];
  for (const [tpId, rows] of measurements) {
    for (const [point, s, m, l, tol] of rows) {
      await prisma.measurement.create({ data: { techPackId: tpId, point, sizeS: s, sizeM: m, sizeL: l, tolerance: tol } });
    }
  }

  // --- V6: sample measurement evaluations for AN-2601 (size M specs) ---
  const tp1Points = await prisma.measurement.findMany({ where: { techPackId: tp1.id }, orderBy: { id: "asc" } });
  const an2601Samples = await prisma.sample.findMany({ where: { styleId: styles["AN-2601"].id } });
  const sampleActuals = {
    // FIT sample: waist out of tolerance → overall FAIL
    FIT: { "Bust (size M)": 88.2, "Waist": 70.9, "Hip": 94.1, "Body length (HPS)": 120.4, "Strap length": 34.6 },
    // PROTO sample: every point inside tolerance → overall PASS
    PROTO: { "Bust (size M)": 87.8, "Waist": 70.2, "Hip": 93.8, "Body length (HPS)": 119.5, "Strap length": 35.1 },
  };
  for (const sample of an2601Samples) {
    const actuals = sampleActuals[sample.type];
    if (!actuals) continue;
    for (const point of tp1Points) {
      const actual = actuals[point.point];
      if (actual === undefined) continue;
      const spec = parseFloat(point.sizeM);
      const tol = Math.abs(parseFloat(String(point.tolerance).replace("±", "")) || 0);
      await prisma.sampleMeasurement.create({
        data: {
          sampleId: sample.id, measurementId: point.id, pointName: point.point, sizeLabel: sample.size,
          specValue: spec, tolerance: tol, actualValue: actual,
          result: Math.abs(actual - spec) <= tol ? "PASS" : "FAIL",
        },
      });
    }
  }

  const commentsData = [
    ["AN-2601", designer.id, "Shortened straps by 1cm after proto fitting — updated in tech pack rev B."],
    ["AN-2601", merch.id, "Silk price confirmed with mill until end of season. Costing holds at target margin."],
    ["NL-2605", designer.id, "Pattern revised for the rejected fit sample: front rise -1.5cm, leg opening +2cm."],
    ["SB-2603", merch.id, "Bulk is 2 days ahead of critical path. Inline inspection booked."],
    ["NL-2609", supplierUser.id, "Quilting pattern sample sent for approval — two diamond sizes included."],
  ];
  for (const [styleNo, userId, body] of commentsData) {
    await prisma.comment.create({ data: { styleId: styles[styleNo].id, userId, body } });
  }

  const activityData = [
    ["AN-2601", designer.id, "STYLE_CREATED", "Style created from SS26 line plan."],
    ["AN-2601", merch.id, "STATUS_CHANGED", "Status changed DEVELOPMENT → SAMPLE."],
    ["AN-2601", designer.id, "SAMPLE_UPDATED", "Fit sample status → RECEIVED."],
    ["NL-2605", designer.id, "SAMPLE_UPDATED", "Fit sample status → REJECTED (rise too high)."],
    ["SB-2603", merch.id, "STATUS_CHANGED", "Status changed COSTING → PRODUCTION."],
    ["NL-2609", merch.id, "BOM_UPDATED", "BOM line added: YKK Concealed Zipper 55cm."],
    ["SB-2607", admin.id, "STATUS_CHANGED", "Status changed PRODUCTION → COMPLETED."],
  ];
  for (const [styleNo, userId, action, detail] of activityData) {
    await prisma.activity.create({ data: { styleId: styles[styleNo].id, userId, action, detail, orgId: demoOrg.id, entityType: "STYLE", entityId: styles[styleNo].id } });
  }

  /* ================= V2 data ================= */

  // --- Variants & SKU matrix for every style ---
  const styleColors = {
    "AN-2601": [["Ivory", "IVR", "#F3EDE2"], ["Black", "BLK", "#1B1B1B"], ["Burgundy", "BRG", "#6E1423"]],
    "AN-2602": [["Navy", "NVY", "#1F2A44"], ["Charcoal", "CHR", "#3A3A3A"]],
    "SB-2603": [["White", "WHT", "#FFFFFF"], ["Sky Blue", "SKY", "#A8C8E8"], ["Sand", "SND", "#D9C7A7"]],
    "NL-2604": [["Charcoal", "CHR", "#3A3A3A"], ["Oatmeal", "OAT", "#D8CDBB"]],
    "NL-2605": [["Indigo", "IND", "#2C3E6B"], ["Washed Black", "WBK", "#2E2E2E"]],
    "SB-2606": [["Sage", "SGE", "#A3B18A"], ["Black", "BLK", "#1B1B1B"]],
    "SB-2607": [["Heather Grey", "HGY", "#9AA0A6"], ["White", "WHT", "#FFFFFF"]],
    "AN-2608": [["Black", "BLK", "#1B1B1B"], ["Champagne", "CHM", "#E6D3A3"]],
    "NL-2609": [["Sage", "SGE", "#A3B18A"], ["Navy", "NVY", "#1F2A44"]],
  };
  const defaultSizes = ["XS", "S", "M", "L", "XL"];
  for (const [styleNo, colors] of Object.entries(styleColors)) {
    const st = styles[styleNo];
    const sizeRows = [];
    for (let i = 0; i < defaultSizes.length; i++) {
      sizeRows.push(await prisma.styleSize.create({ data: { styleId: st.id, label: defaultSizes[i], sortOrder: i } }));
    }
    for (const [name, code, hex] of colors) {
      const color = await prisma.styleColor.create({ data: { styleId: st.id, name, code, hex } });
      for (const size of sizeRows) {
        await prisma.variant.create({
          data: { styleId: st.id, colorId: color.id, sizeId: size.id, sku: `${styleNo}-${code}-${size.label}` },
        });
      }
    }
  }

  // --- BOM v2: waste % by material type + one color-scoped line ---
  const allLines = await prisma.bomLine.findMany({ include: { material: true } });
  for (const l of allLines) {
    const waste = l.material.type === "Fabric" ? 5 : l.material.type === "Trim" ? 2 : 1;
    await prisma.bomLine.update({ where: { id: l.id }, data: { wastePct: waste } });
  }
  const silkShell = allLines.find((l) => l.styleId === styles["AN-2601"].id && l.material.code === "FAB-1001");
  if (silkShell) {
    await prisma.bomLine.update({ where: { id: silkShell.id }, data: { colorScope: "IVR" } });
  }
  const bomCostInclWaste = async (styleId) => {
    const lines = await prisma.bomLine.findMany({ where: { styleId } });
    return lines.reduce((s, l) => s + l.quantity * l.unitPrice * (1 + l.wastePct / 100), 0);
  };

  // --- Costing scenarios ---
  const an2602Mat = await bomCostInclWaste(styles["AN-2602"].id);
  await prisma.costScenario.create({
    data: {
      styleId: styles["AN-2602"].id, name: "Jakarta FOB — PT Garment Indo Prima", supplierId: supJakarta.id,
      materialCost: an2602Mat, laborCost: 22, overheadCost: 8.5, freightCost: 3.2, dutyPct: 12, marginPct: 55,
      notes: "FOB Jakarta, sea freight to Rotterdam, EU duty 12%.",
    },
  });
  await prisma.costScenario.create({
    data: {
      styleId: styles["AN-2602"].id, name: "Istanbul DDP — Istanbul Denim Works", supplierId: supIstanbul.id,
      materialCost: an2602Mat * 1.06, laborCost: 26.5, overheadCost: 9.4, freightCost: 1.8, dutyPct: 0, marginPct: 55,
      notes: "DDP warehouse, duty-free under EU–TR customs union; higher labor.",
    },
  });
  const nl2609Mat = await bomCostInclWaste(styles["NL-2609"].id);
  await prisma.costScenario.create({
    data: {
      styleId: styles["NL-2609"].id, name: "Dhaka FOB — round 2", supplierId: supDhaka.id,
      materialCost: nl2609Mat, laborCost: 12.6, overheadCost: 5.1, freightCost: 2.6, dutyPct: 12, marginPct: 52,
      notes: "Costing round 2 target — factory asked to hold round-1 pricing.",
    },
  });

  // --- RFQ with 3 quotes on AN-2602 ---
  const rfq = await prisma.rfq.create({
    data: {
      orgId: demoOrg.id, code: "RFQ-0001", styleId: styles["AN-2602"].id,
      title: "AW26 blazer bulk costing — 3 factories", status: "QUOTES_RECEIVED",
      dueDate: d(10), notes: "Target 1,200 units across 2 colorways. Quotes must include half-canvas construction.",
    },
  });
  await prisma.rfqQuote.create({ data: { rfqId: rfq.id, supplierId: supJakarta.id, unitPrice: 88.4, moq: 600, leadTimeDays: 60, notes: "Half-canvas included; MOP buttons included.", status: "SUBMITTED" } });
  await prisma.rfqQuote.create({ data: { rfqId: rfq.id, supplierId: supIstanbul.id, unitPrice: 97.9, moq: 500, leadTimeDays: 45, notes: "Faster lead time; price valid 30 days.", status: "SUBMITTED" } });
  await prisma.rfqQuote.create({ data: { rfqId: rfq.id, supplierId: supDhaka.id, unitPrice: 84.75, moq: 1000, leadTimeDays: 75, notes: "Best price; tailoring line is new — audit required before award.", status: "SUBMITTED" } });
  const rfq2 = await prisma.rfq.create({
    data: {
      orgId: demoOrg.id, code: "RFQ-0002", styleId: styles["NL-2609"].id,
      title: "Gilet quilting + make — round 2", status: "OPEN",
      dueDate: d(16), notes: "Recycled fill supplied by Dhaka Knit; quote make + quilting only.",
    },
  });
  await prisma.rfqQuote.create({ data: { rfqId: rfq2.id, supplierId: supDhaka.id, unitPrice: 26.3, moq: 800, leadTimeDays: 50, notes: "Quilting in-house.", status: "SUBMITTED" } });
  await prisma.rfq.update({ where: { id: rfq2.id }, data: { status: "QUOTES_RECEIVED" } });

  // --- Approvals in mixed states ---
  await prisma.approval.create({
    data: {
      orgId: demoOrg.id, entityType: "SAMPLE", entityId: 1, entityLabel: "AN-2601 Proto sample", styleId: styles["AN-2601"].id,
      title: "Proto sample sign-off — AN-2601", steps: "Design review → Fit check → Final sign-off",
      approverRole: "DESIGNER", status: "APPROVED", comment: "Approved with strap length -1cm noted for fit sample.",
      requestedById: designer.id, decidedById: designer.id, decidedAt: d(-38),
    },
  });
  await prisma.approval.create({
    data: {
      orgId: demoOrg.id, entityType: "TECHPACK", entityId: tp1.id, entityLabel: "AN-2601 Tech Pack v1", styleId: styles["AN-2601"].id,
      title: "Tech pack release for PP sample", steps: "Designer check → Merchandiser check",
      approverRole: "MERCHANDISER", status: "PENDING",
      requestedById: designer.id,
    },
  });
  await prisma.approval.create({
    data: {
      orgId: demoOrg.id, entityType: "COSTSCENARIO", entityId: 1, entityLabel: "AN-2602 Jakarta FOB scenario", styleId: styles["AN-2602"].id,
      title: "Costing approval — AN-2602 round 2", steps: "Costing review → Margin check → Final approval",
      approverRole: "ADMIN", status: "PENDING",
      requestedById: merch.id,
    },
  });
  await prisma.approval.create({
    data: {
      orgId: demoOrg.id, entityType: "STYLE", entityId: styles["NL-2605"].id, entityLabel: "NL-2605 Wide-Leg Stretch Jean", styleId: styles["NL-2605"].id,
      title: "Fit revision approval — NL-2605", steps: "Pattern revision → Fit sample remake",
      approverRole: "DESIGNER", status: "REJECTED", comment: "Rise still 0.5cm high on paper pattern — correct before remake.",
      requestedById: merch.id, decidedById: designer.id, decidedAt: d(-5),
    },
  });

  // --- Quality & compliance items ---
  const qualityData = [
    ["LAB_DIP", "Lab dip round 2 — Sage ripstop", "SB-2606", supDhaka.id, "SUBMITTED", "PENDING", 4, "Pantone 16-0225 TCX match required under D65."],
    ["LAB_DIP", "Lab dip — Burgundy silk crepe", "AN-2601", supJakarta.id, "APPROVED", "PASS", -12, "Shade approved, slight metamerism acceptable."],
    ["STRIKE_OFF", "Strike-off — quilting diamond pattern", "NL-2609", supDhaka.id, "IN_PROGRESS", "PENDING", 6, "Two diamond sizes submitted; 8cm selected pending final check."],
    ["TEST_REPORT", "Colorfastness & shrinkage test — Merino jersey", "NL-2604", supDhaka.id, "PENDING", "PENDING", 14, "ISO 105-C06 wash fastness + dimensional stability, SGS Dhaka."],
    ["TEST_REPORT", "Seam strength test — Stretch denim", "NL-2605", supIstanbul.id, "APPROVED", "FAIL", -9, "Seat seam failed at 180N (spec 220N). CAPA opened."],
    ["INSPECTION", "Inline inspection — SB-2603 bulk production", "SB-2603", supJakarta.id, "IN_PROGRESS", "PENDING", -2, "AQL 2.5, 40% of order produced at inspection date."],
    ["INSPECTION", "Final inspection — SB-2607 rib tank", "SB-2607", supDhaka.id, "CLOSED", "PASS", -29, "Passed AQL 1.5. Shipment released."],
    ["CAPA", "CAPA-01 — Denim seam strength failure", "NL-2605", supIstanbul.id, "IN_PROGRESS", "PENDING", 12, "Root cause: stitch density 7/cm vs spec 9/cm. Factory to recalibrate and re-test."],
  ];
  for (const [type, title, styleNo, supplierId, status, result, dueOffset, comments] of qualityData) {
    await prisma.qualityItem.create({
      data: { orgId: demoOrg.id, type, title, styleId: styles[styleNo].id, supplierId, status, result, dueDate: d(dueOffset), comments },
    });
  }

  // --- Purchase orders with WIP ---
  const poData = [
    ["PO-2601", "SB-2603", supJakarta.id, "XS:200, S:600, M:900, L:600, XL:200", 14.6, "IN_PRODUCTION", -8, 20, "FOB Jakarta, vessel booking confirmed.",
      [["Fabric booked", 100, "Poplin + buttons in house."], ["Cutting", 100, "All markers cut."], ["Sewing", 62, "Line 3 running, output on plan."]]],
    ["PO-2602", "SB-2607", supDhaka.id, "XS:300, S:800, M:1200, L:800, XL:400", 6.9, "DELIVERED", -60, -28, "Delivered to DC, GRN posted.",
      [["Fabric booked", 100, ""], ["Sewing", 100, ""], ["Packing", 100, "Cartons labelled per DC spec."]]],
    ["PO-2603", "NL-2605", supIstanbul.id, "XS:150, S:400, M:600, L:400, XL:150", 24.8, "ISSUED", 20, 38, "Pending fit revision approval before cutting.",
      []],
    ["PO-2604", "AN-2601", supJakarta.id, "XS:100, S:250, M:350, L:250, XL:100", 38.5, "QC", 5, 45, "Silk handled with white-glove QC.",
      [["Fabric booked", 100, "Silk crepe received, shade checked."], ["Sewing", 95, "Final 40 pcs on line."], ["QC", 40, "Inline QC in progress, 2% minor defects."]]],
  ];
  for (const [poNumber, styleNo, supplierId, breakdown, unitPrice, status, exOffset, shipOffset, notes, wips] of poData) {
    const qty = breakdown.split(",").reduce((s, p) => s + parseInt(p.split(":")[1] || "0", 10), 0);
    const po = await prisma.purchaseOrder.create({
      data: {
        orgId: demoOrg.id, poNumber, styleId: styles[styleNo].id, supplierId, quantity: qty, sizeBreakdown: breakdown,
        unitPrice, status, exFactoryDate: d(exOffset), shipDate: d(shipOffset), notes,
      },
    });
    for (const [stage, pct, note] of wips) {
      await prisma.wipUpdate.create({ data: { poId: po.id, stage, pctComplete: pct, note } });
    }
    const tradeTerms = {
      "PO-2601": { incoterm: "FOB", paymentTerms: "T/T 30 days after B/L date" },
      "PO-2602": { incoterm: "CIF", paymentTerms: "L/C at sight" },
      "PO-2603": { incoterm: "FOB", paymentTerms: "T/T 60 days after B/L date" },
      "PO-2604": { incoterm: "DDP", paymentTerms: "T/T 30 days after delivery" },
    }[poNumber];
    if (tradeTerms) await prisma.purchaseOrder.update({ where: { id: po.id }, data: tradeTerms });
  }

  // --- Line plans AW26 per brand (+ SS26 context) ---
  await prisma.linePlan.create({ data: { orgId: demoOrg.id, season: "AW26", brand: "ATELIER NOIR", targetStyles: 4, targetUnits: 4000, budget: 220000, notes: "Tailoring-led season; blazer is the margin driver." } });
  await prisma.linePlan.create({ data: { orgId: demoOrg.id, season: "AW26", brand: "STUDIO BASICS", targetStyles: 3, targetUnits: 6000, budget: 150000, notes: "Outerwear concept to be confirmed at range review." } });
  await prisma.linePlan.create({ data: { orgId: demoOrg.id, season: "AW26", brand: "NORDLYS", targetStyles: 4, targetUnits: 5000, budget: 180000, notes: "Knitwear + outerwear; gilet costing round 2 critical." } });
  await prisma.linePlan.create({ data: { orgId: demoOrg.id, season: "SS26", brand: "ATELIER NOIR", targetStyles: 5, targetUnits: 4500, budget: 200000, notes: "Silk dress is the hero piece for drop 1." } });
  await prisma.linePlan.create({ data: { orgId: demoOrg.id, season: "SS26", brand: "STUDIO BASICS", targetStyles: 4, targetUnits: 9000, budget: 160000, notes: "Core replenishment focus." } });
  await prisma.linePlan.create({ data: { orgId: demoOrg.id, season: "SS26", brand: "NORDLYS", targetStyles: 3, targetUnits: 3000, budget: 110000, notes: "Denim capsule." } });

  // --- Initial version-history snapshots ---
  await prisma.versionHistory.create({
    data: {
      entityType: "TECHPACK", entityId: tp1.id, styleId: styles["AN-2601"].id, version: 1,
      snapshot: JSON.stringify({ construction: tp1.construction, careInstructions: tp1.careInstructions }),
      note: "Initial tech pack issue", userId: designer.id,
    },
  });
  const an2601Lines = await prisma.bomLine.findMany({ where: { styleId: styles["AN-2601"].id }, include: { material: true } });
  await prisma.versionHistory.create({
    data: {
      entityType: "BOM", entityId: styles["AN-2601"].id, styleId: styles["AN-2601"].id, version: 1,
      snapshot: JSON.stringify(an2601Lines.map((l) => ({ material: l.material.code, quantity: l.quantity, unitPrice: l.unitPrice, wastePct: l.wastePct }))),
      note: "Initial BOM with waste allowances", userId: merch.id,
    },
  });

  /* ================= V3 data ================= */

  // --- FX rates (units per 1 USD) ---
  const fxRates = [
    ["EUR", "Euro", 0.92],
    ["GBP", "British Pound", 0.79],
    ["CNY", "Chinese Yuan", 7.24],
    ["IDR", "Indonesian Rupiah", 16250],
  ];
  for (const [code, name, rate] of fxRates) {
    await prisma.currencyRate.create({ data: { orgId: demoOrg.id, code, name, rate } });
  }

  // --- Workflow templates (one per approval entity type) ---
  const templates = {
    STYLE: [["Design review", "DESIGNER"], ["Costing check", "MERCHANDISER"], ["Final sign-off", "ADMIN"]],
    TECHPACK: [["Designer check", "DESIGNER"], ["Merchandiser check", "MERCHANDISER"]],
    SAMPLE: [["Fit review", "DESIGNER"], ["Final approval", "MERCHANDISER"]],
    COSTSCENARIO: [["Costing review", "MERCHANDISER"], ["Margin check", "ADMIN"]],
  };
  for (const [entityType, steps] of Object.entries(templates)) {
    await prisma.workflowTemplate.create({
      data: { orgId: demoOrg.id, entityType, steps: JSON.stringify(steps.map(([name, approverRole]) => ({ name, approverRole }))) },
    });
  }

  // --- Packaging & artwork proofs on two styles ---
  const pkgSets = [
    ["AN-2601", [
      ["MAIN_LABEL", "Woven Main Label — ATELIER NOIR", "45×15mm damask weave, black ground, ivory logo", [
        [1, "APPROVED", "[Seed] Printer proof checked against brand book — logo weave density OK.\n[Seed] Approved for bulk by Lena Vogt."],
      ]],
      ["HANGTAG", "Hangtag — ATELIER NOIR SS26", "350gsm recycled board, matte lamination, cotton string", [
        [1, "CHANGES_REQUESTED", "[Seed] Barcode overlaps the season text — move barcode 4mm down and resubmit."],
        [2, "IN_PROOF", "[Seed] Barcode repositioned; awaiting print proof scan from supplier."],
      ]],
    ]],
    ["SB-2603", [
      ["POLYBAG", "Recycled Polybag with Warning Print", "LDPE 100% recycled, suffocation warning in EN/FR/DE", [
        [1, "IN_PROOF", "[Seed] Warning print artwork sent to PT Garment Indo Prima for proofing."],
      ]],
      ["CARE_LABEL", "Care Label — STUDIO BASICS", "Satin print label, wash symbols per ISO 3758", [
        [1, "APPROVED", "[Seed] Symbols verified against care instructions in tech pack."],
      ]],
    ]],
  ];
  for (const [styleNo, items] of pkgSets) {
    for (const [type, name, spec, proofs] of items) {
      const item = await prisma.packagingItem.create({
        data: { styleId: styles[styleNo].id, type, name, spec },
      });
      for (const [version, status, comments] of proofs) {
        await prisma.packagingProof.create({
          data: { itemId: item.id, version, status, comments, createdById: designer.id },
        });
      }
    }
  }

  // --- Material purchase orders ---
  const materialOrdersData = [
    ["MPO-0001", "FAB-1001", supJakarta.id, 500, 500, "RECEIVED", -40, -25, "Silk crepe for AN-2601 bulk — lot S-221 shade approved."],
    ["MPO-0002", "FAB-1004", supIstanbul.id, 800, 0, "ORDERED", -3, 30, "Denim booking for NL-2605 — pending fit revision before cutting at factory."],
    ["MPO-0003", "FAB-1003", supDhaka.id, 300, 120, "PARTIALLY_RECEIVED", -14, 10, "Merino jersey — first 120m air-freighted for proto, balance by sea."],
    ["MPO-0004", "TRM-2002", supShenzhen.id, 5000, 0, "DRAFT", 0, 21, "Zipper replenishment across AW26 styles — draft, confirm quantities."],
  ];
  for (const [poNumber, code, supplierId, qty, received, status, orderOff, expOff, notes] of materialOrdersData) {
    const mat = materials[code];
    await prisma.materialOrder.create({
      data: {
        orgId: demoOrg.id, poNumber, materialId: mat.id, supplierId, quantity: qty, receivedQty: received,
        unit: mat.unit, unitPrice: mat.unitPrice, orderDate: d(orderOff), expectedDate: d(expOff),
        status, notes,
      },
    });
  }

  // --- Starter notifications for the admin inbox ---
  await prisma.notification.createMany({
    data: [
      {
        userId: admin.id, type: "RFQ_QUOTE", read: false,
        title: "New quote on RFQ-0001",
        body: "Dhaka Knit Composite Ltd quoted 84.75/pc (MOQ 1000, lead 75d) — AW26 blazer bulk costing — 3 factories",
        link: "/rfqs/1",
      },
      {
        userId: admin.id, type: "APPROVAL_REQUESTED", read: false,
        title: "Approval requested: Costing approval — AN-2602 round 2",
        body: "COSTSCENARIO — AN-2602 Jakarta FOB scenario",
        link: `/styles/${styles["AN-2602"].id}`,
      },
      {
        userId: admin.id, type: "SAMPLE_STATUS", read: true,
        title: "Sample FIT → RECEIVED",
        body: "AN-2601 — Bias-Cut Silk Slip Dress",
        link: "/samples",
      },
      {
        userId: merch.id, type: "APPROVAL_REQUESTED", read: false,
        title: "Approval requested: Tech pack release for PP sample",
        body: "TECHPACK — AN-2601 Tech Pack v1",
        link: `/styles/${styles["AN-2601"].id}`,
      },
    ],
  });

  // --- Visual board with every style placed ---
  const board = await prisma.board.create({
    data: { orgId: demoOrg.id, name: "AW26 / SS26 Range Review", season: "", brand: "" },
  });
  const byStatus = {};
  for (const s of Object.values(styles)) {
    byStatus[s.status] = byStatus[s.status] ?? 0;
    await prisma.boardItem.create({
      data: { boardId: board.id, styleId: s.id, position: byStatus[s.status]++ },
    });
  }

  // --- V6: change requests (one PENDING, one auto-applied, one approved-manual) ---
  await prisma.changeRequest.create({
    data: {
      orgId: demoOrg.id, entityType: "STYLE", entityId: styles["AN-2602"].id,
      entityLabel: "AN-2602 — Double-Breasted Wool Blazer", changeType: "TARGET_PRICE",
      field: "Target price (USD)", currentValue: "249", proposedValue: "239",
      reason: "Wool twill quote came in above plan; a $239 retail keeps the margin target if costing round 2 lands.",
      status: "PENDING", requestedById: merch.id,
    },
  });
  await prisma.changeRequest.create({
    data: {
      orgId: demoOrg.id, entityType: "STYLE", entityId: styles["SB-2603"].id,
      entityLabel: "SB-2603 — Essential Organic Poplin Shirt", changeType: "TARGET_PRICE",
      field: "Target price (USD)", currentValue: "65", proposedValue: "69",
      reason: "Core-range price alignment with the SS26 price architecture.",
      status: "APPLIED", requestedById: merch.id, reviewedById: admin.id,
      reviewNote: "Approved and applied automatically.", appliedAt: d(-2),
    },
  });
  await prisma.changeRequest.create({
    data: {
      orgId: demoOrg.id, entityType: "SUPPLIER", entityId: supShenzhen.id,
      entityLabel: "Shenzhen Bright Trims Co.", changeType: "OTHER",
      field: "Trim lead time", currentValue: "5 days", proposedValue: "4 days",
      reason: "Factory confirmed a faster trim line on the weekly call; record needs updating.",
      status: "APPROVED", requestedById: designer.id, reviewedById: admin.id,
      reviewNote: "Agreed — applied manually by the team in the supplier record.",
    },
  });

  // --- Second organization (multi-tenancy isolation proof) ---
  const org2 = await prisma.organization.create({
    data: { name: "Bali Apparel Studio", slug: "bali-apparel", plan: "GROWTH", country: "Indonesia", industry: "Resort wear brand" },
  });
  await seedPermissions(org2.id);
  await prisma.user.create({
    data: { orgId: org2.id, name: "Sari Dewi", email: "admin@baliapparel.co", password: pw("BaliAdmin123"), role: "ADMIN" },
  });
  const org2Supplier = await prisma.supplier.create({
    data: {
      orgId: org2.id, name: "Bali Weave Collective", country: "Indonesia", contactName: "Made Wirawan",
      contactEmail: "made@baliweave.id", phone: "+62 361 555 778", rating: 4.8,
      notes: "Handloom partner for resort capsules.",
    },
  });
  const org2Material = await prisma.material.create({
    data: {
      orgId: org2.id, code: "FAB-9001", name: "Handloom Cotton Ikat", type: "Fabric",
      composition: "100% Cotton", color: "Terracotta", unit: "m", unitPrice: 9.4,
      sustainabilityScore: 82, certifications: "GOTS", carbonFactor: 2.1, supplierId: org2Supplier.id,
    },
  });
  const org2Style = await prisma.style.create({
    data: {
      orgId: org2.id, styleNumber: "BA-1001", name: "Ikat Wrap Dress", brand: "BALI APPAREL",
      season: "SS26", category: "Dresses", status: "DEVELOPMENT",
      description: "Resort capsule hero piece in handloom ikat.", targetPrice: 120, laborCost: 9, overheadCost: 4,
    },
  });
  await prisma.bomLine.create({
    data: { styleId: org2Style.id, materialId: org2Material.id, placement: "Shell", quantity: 2.4, unit: "m", unitPrice: org2Material.unitPrice, wastePct: 5 },
  });

  console.log("Seed complete:");
  console.log(" users:", await prisma.user.count());
  console.log(" suppliers:", await prisma.supplier.count());
  console.log(" materials:", await prisma.material.count());
  console.log(" styles:", await prisma.style.count());
  console.log(" bomLines:", await prisma.bomLine.count());
  console.log(" samples:", await prisma.sample.count());
  console.log(" milestones:", await prisma.milestone.count());
  console.log(" variants:", await prisma.variant.count());
  console.log(" costScenarios:", await prisma.costScenario.count());
  console.log(" rfqs:", await prisma.rfq.count(), "quotes:", await prisma.rfqQuote.count());
  console.log(" approvals:", await prisma.approval.count());
  console.log(" qualityItems:", await prisma.qualityItem.count());
  console.log(" purchaseOrders:", await prisma.purchaseOrder.count(), "wip:", await prisma.wipUpdate.count());
  console.log(" linePlans:", await prisma.linePlan.count());
  console.log(" versionHistory:", await prisma.versionHistory.count());
  console.log(" attachments:", await prisma.attachment.count());
  console.log(" notifications:", await prisma.notification.count());
  console.log(" boards:", await prisma.board.count(), "boardItems:", await prisma.boardItem.count());
  console.log(" materialOrders:", await prisma.materialOrder.count());
  console.log(" packagingItems:", await prisma.packagingItem.count(), "proofs:", await prisma.packagingProof.count());
  console.log(" currencyRates:", await prisma.currencyRate.count());
  console.log(" workflowTemplates:", await prisma.workflowTemplate.count());
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
