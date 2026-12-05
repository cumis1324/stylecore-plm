/* StyleCore PLM — seed data: realistic fashion/garment development data */
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

const DAY = 24 * 3600 * 1000;
const now = Date.now();
const d = (offsetDays) => new Date(now + offsetDays * DAY);

async function main() {
  // wipe in dependency order (safe to re-run)
  await prisma.activity.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.measurement.deleteMany();
  await prisma.techPack.deleteMany();
  await prisma.milestone.deleteMany();
  await prisma.sample.deleteMany();
  await prisma.bomLine.deleteMany();
  await prisma.style.deleteMany();
  await prisma.material.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.user.deleteMany();

  const pw = (plain) => bcrypt.hashSync(plain, 10);

  const admin = await prisma.user.create({
    data: { name: "Ava Prameswari", email: "admin@stylecore.demo", password: pw("admin123"), role: "ADMIN" },
  });
  const merch = await prisma.user.create({
    data: { name: "Marco Chen", email: "merch@stylecore.demo", password: pw("merch123"), role: "MERCHANDISER" },
  });
  const designer = await prisma.user.create({
    data: { name: "Lena Vogt", email: "design@stylecore.demo", password: pw("design123"), role: "DESIGNER" },
  });
  const supplierUser = await prisma.user.create({
    data: { name: "Ravi Patel", email: "supplier@stylecore.demo", password: pw("supplier123"), role: "SUPPLIER" },
  });

  const supJakarta = await prisma.supplier.create({
    data: {
      name: "PT Garment Indo Prima", country: "Indonesia", contactName: "Budi Santoso",
      contactEmail: "budi@garmentindoprima.co.id", phone: "+62 21 555 0142", rating: 4.5,
      notes: "Main CMT partner for dresses and shirting. MOQ 300 pcs/style.",
    },
  });
  const supDhaka = await prisma.supplier.create({
    data: {
      name: "Dhaka Knit Composite Ltd", country: "Bangladesh", contactName: "Farhana Rahman",
      contactEmail: "farhana@dhakaknit.com.bd", phone: "+880 2 881 2233", rating: 4.2,
      notes: "Knitwear specialist, GOTS-certified yarns available.",
    },
  });
  const supShenzhen = await prisma.supplier.create({
    data: {
      name: "Shenzhen Bright Trims Co.", country: "China", contactName: "Li Wei",
      contactEmail: "liwei@brighttrims.cn", phone: "+86 755 8890 1122", rating: 4.0,
      notes: "Buttons, zippers and labels. Fast sampling, 5-day trim lead time.",
    },
  });
  const supIstanbul = await prisma.supplier.create({
    data: {
      name: "Istanbul Denim Works", country: "Turkey", contactName: "Elif Yilmaz",
      contactEmail: "elif@istanbuldenim.com.tr", phone: "+90 212 456 7788", rating: 4.8,
      notes: "Premium denim mill and laundry. Laser + ozone wash capability.",
    },
  });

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
  const materials = {};
  for (const m of materialsData) {
    materials[m.code] = await prisma.material.create({ data: m });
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
    styles[s.styleNumber] = await prisma.style.create({ data: s });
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
    await prisma.activity.create({ data: { styleId: styles[styleNo].id, userId, action, detail } });
  }

  console.log("Seed complete:");
  console.log(" users:", await prisma.user.count());
  console.log(" suppliers:", await prisma.supplier.count());
  console.log(" materials:", await prisma.material.count());
  console.log(" styles:", await prisma.style.count());
  console.log(" bomLines:", await prisma.bomLine.count());
  console.log(" samples:", await prisma.sample.count());
  console.log(" milestones:", await prisma.milestone.count());
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
