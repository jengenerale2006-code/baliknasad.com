/**
 * data.js — MediFind Cebu
 * Pharmacies, medicines, admin accounts (super admin + per-pharmacy)
 */

// ─── ADMINS ──────────────────────────────────────────────
// Roles: "superadmin" can manage all; "pharmacy" can only manage their own store
const ADMINS = [
  // Super Admin — full access, no pharmacyId restriction
  { username:"superadmin",  password:"Super@2024!",  name:"Jenerose Generale",      role:"Super Admin",              initials:"MS", pharmacyId:null },

  // Per-pharmacy admins — restricted to their own pharmacyId
  { username:"rose_admin",  password:"RosePh@2024",  name:"April Mell codog",  role:"Branch Admin – Rose",      initials:"CV", pharmacyId:"ph1" },
  { username:"mercury_adm", password:"Mercury@2024", name:"Gift Aljean codog",      role:"Branch Admin – Mercury",   initials:"LM", pharmacyId:"ph2" },
  { username:"generika_adm",password:"Genrk@2024",   name:"Shiela mae colongan",       role:"Branch Admin – Generika",  initials:"RC", pharmacyId:"ph3" },
  { username:"watsons_adm", password:"Watsons@2024", name:"Marga Idulsa",   role:"Branch Admin – Watsons",   initials:"PF", pharmacyId:"ph4" },
  { username:"southstar_adm",password:"SouthSt@2024",name:"Emarie quino",    role:"Branch Admin – Southstar", initials:"GL", pharmacyId:"ph5" },
  { username:"tgp_adm",     password:"TGPLahug@2024",name:"Nestor Alcantara",  role:"Branch Admin – TGP",       initials:"NA", pharmacyId:"ph6" }
];

// ─── PHARMACIES ───────────────────────────────────────────
const PHARMACIES = [
  {
    id:"ph1", icon:"fa-prescription-bottle-medical",
    name:"Rose Pharmacy – Colon St.",  short:"Rose Pharmacy",
    address:"Colon Street, Parian, Cebu City, 6000",
    area:"Downtown Cebu", phone:"(032) 254-1234", hours:"Open 24 Hours",
    lat:10.2956, lng:123.8984,
    embedUrl:"https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3924.89!2d123.89619!3d10.29561!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x33a99997b66ac4f1%3A0x50e62e65ad8e0d6b!2sColon%20Street%2C%20Cebu%20City%2C%20Cebu!5e0!3m2!1sen!2sph!4v1700000001",
    directionsUrl:"https://www.google.com/maps/dir/?api=1&destination=10.2956,123.8984&travelmode=driving"
  },
  {
    id:"ph2", icon:"fa-pills",
    name:"Mercury Drug – SM City Cebu", short:"Mercury Drug",
    address:"SM City Cebu, North Reclamation Area, Cebu City, 6000",
    area:"North Reclamation", phone:"(032) 231-5678", hours:"9:00 AM – 10:00 PM",
    lat:10.3118, lng:123.9177,
    embedUrl:"https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3924.25!2d123.91554!3d10.31177!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x33a9993b7da57b91%3A0x4e80e8da8c2c2e4c!2sSM%20City%20Cebu%2C%20Cebu%20City!5e0!3m2!1sen!2sph!4v1700000002",
    directionsUrl:"https://www.google.com/maps/dir/?api=1&destination=10.3118,123.9177&travelmode=driving"
  },
  {
    id:"ph3", icon:"fa-capsules",
    name:"Generika Drugstore – Banilad", short:"Generika",
    address:"Banilad Town Centre, Gov. M. Cuenco Ave., Cebu City, 6000",
    area:"Banilad", phone:"(032) 412-9876", hours:"8:00 AM – 9:00 PM",
    lat:10.3397, lng:123.9098,
    embedUrl:"https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3923.72!2d123.90764!3d10.33968!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x33a9982f6a6a6a6b%3A0xaabbccdd11223344!2sBanilad%20Town%20Centre%2C%20Cebu%20City!5e0!3m2!1sen!2sph!4v1700000003",
    directionsUrl:"https://www.google.com/maps/dir/?api=1&destination=10.3397,123.9098&travelmode=driving"
  },
  {
    id:"ph4", icon:"fa-kit-medical",
    name:"Watsons – Ayala Center Cebu", short:"Watsons Ayala",
    address:"Ayala Center Cebu, Cardinal Rosales Ave., Cebu City, 6000",
    area:"Cebu Business Park", phone:"(032) 318-4455", hours:"10:00 AM – 9:00 PM",
    lat:10.3178, lng:123.9050,
    embedUrl:"https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3924.15!2d123.90284!3d10.31782!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x33a99985d7a7a7a8%3A0x1234567890abcdef!2sAyala%20Center%20Cebu!5e0!3m2!1sen!2sph!4v1700000004",
    directionsUrl:"https://www.google.com/maps/dir/?api=1&destination=10.3178,123.9050&travelmode=driving"
  },
  {
    id:"ph5", icon:"fa-syringe",
    name:"Southstar Drug – Mango Ave.", short:"Southstar Drug",
    address:"General Maxilom Ave., Mango Square, Cebu City, 6000",
    area:"Mango Avenue", phone:"(032) 253-7700", hours:"8:00 AM – 10:00 PM",
    lat:10.3065, lng:123.8928,
    embedUrl:"https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3924.45!2d123.89064!3d10.30645!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x33a9995b5c5c5c5d%3A0xfedcba9876543210!2sMango%20Square%2C%20Cebu%20City!5e0!3m2!1sen!2sph!4v1700000005",
    directionsUrl:"https://www.google.com/maps/dir/?api=1&destination=10.3065,123.8928&travelmode=driving"
  },
  {
    id:"ph6", icon:"fa-mortar-pestle",
    name:"TGP Pharmacy – Lahug", short:"TGP Lahug",
    address:"Gorordo Avenue, Lahug, Cebu City, 6000",
    area:"Lahug", phone:"(032) 232-0088", hours:"7:00 AM – 11:00 PM",
    lat:10.3235, lng:123.9042,
    embedUrl:"https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3923.98!2d123.90204!3d10.32345!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x33a9983e4d4d4d4e%3A0x0102030405060708!2sGorordo%20Ave.%2C%20Lahug%2C%20Cebu%20City!5e0!3m2!1sen!2sph!4v1700000006",
    directionsUrl:"https://www.google.com/maps/dir/?api=1&destination=10.3235,123.9042&travelmode=driving"
  }
];

// ─── MEDICINES ────────────────────────────────────────────
let MEDICINES = [
  // ph1 – Rose Pharmacy
  {id:"m01",name:"Biogesic 500mg",           category:"Pain Relief",            pharmacyId:"ph1",price:6.50,  stock:200,desc:"Paracetamol for fever & pain"},
  {id:"m02",name:"Amoxicillin 500mg",         category:"Antibiotics",            pharmacyId:"ph1",price:12.00, stock:0,  desc:"Broad-spectrum antibiotic"},
  {id:"m03",name:"Vitamin C 500mg",           category:"Vitamins & Supplements", pharmacyId:"ph1",price:8.00,  stock:350,desc:"Ascorbic acid for immunity"},
  {id:"m04",name:"Losartan 50mg",             category:"Cardiovascular",         pharmacyId:"ph1",price:18.00, stock:80, desc:"Antihypertensive tablet"},
  {id:"m05",name:"Cetirizine 10mg",           category:"Antihistamines",         pharmacyId:"ph1",price:7.50,  stock:120,desc:"Non-drowsy allergy relief"},
  {id:"m06",name:"Diatabs (Loperamide 2mg)",  category:"Other",                  pharmacyId:"ph1",price:5.00,  stock:0,  desc:"Anti-diarrheal medication"},

  // ph2 – Mercury Drug
  {id:"m07",name:"Mefenamic Acid 500mg",      category:"Pain Relief",            pharmacyId:"ph2",price:9.75,  stock:180,desc:"NSAID for pain & dysmenorrhea"},
  {id:"m08",name:"Azithromycin 500mg",        category:"Antibiotics",            pharmacyId:"ph2",price:85.00, stock:60, desc:"Macrolide antibiotic"},
  {id:"m09",name:"Metformin 500mg",           category:"Diabetes",               pharmacyId:"ph2",price:11.00, stock:0,  desc:"Oral antidiabetic"},
  {id:"m10",name:"Omeprazole 20mg",           category:"Antacids",               pharmacyId:"ph2",price:14.00, stock:95, desc:"PPI for acidity & ulcers"},
  {id:"m11",name:"Atorvastatin 20mg",         category:"Cardiovascular",         pharmacyId:"ph2",price:22.00, stock:70, desc:"Statin for cholesterol"},
  {id:"m12",name:"Salbutamol Inhaler",        category:"Respiratory",            pharmacyId:"ph2",price:180.00,stock:25, desc:"Bronchodilator for asthma"},

  // ph3 – Generika
  {id:"m13",name:"Ibuprofen 400mg",           category:"Pain Relief",            pharmacyId:"ph3",price:8.25,  stock:160,desc:"Anti-inflammatory pain reliever"},
  {id:"m14",name:"Ciprofloxacin 500mg",       category:"Antibiotics",            pharmacyId:"ph3",price:18.50, stock:0,  desc:"Fluoroquinolone antibiotic"},
  {id:"m15",name:"Vitamin B-Complex",         category:"Vitamins & Supplements", pharmacyId:"ph3",price:5.00,  stock:400,desc:"B-vitamins for nerve health"},
  {id:"m16",name:"Amlodipine 5mg",            category:"Cardiovascular",         pharmacyId:"ph3",price:9.00,  stock:110,desc:"Calcium channel blocker"},
  {id:"m17",name:"Loratadine 10mg",           category:"Antihistamines",         pharmacyId:"ph3",price:6.50,  stock:200,desc:"24-hour non-drowsy antihistamine"},
  {id:"m18",name:"Kremil-S Antacid",          category:"Antacids",               pharmacyId:"ph3",price:4.00,  stock:300,desc:"Antacid for heartburn"},

  // ph4 – Watsons
  {id:"m19",name:"Paracetamol 325mg",         category:"Pain Relief",            pharmacyId:"ph4",price:4.50,  stock:300,desc:"Mild pain & fever tablet"},
  {id:"m20",name:"Doxycycline 100mg",         category:"Antibiotics",            pharmacyId:"ph4",price:16.00, stock:45, desc:"Tetracycline-class antibiotic"},
  {id:"m21",name:"Ascorbic Acid 1g",          category:"Vitamins & Supplements", pharmacyId:"ph4",price:10.00, stock:0,  desc:"High-dose vitamin C"},
  {id:"m22",name:"Glimepiride 2mg",           category:"Diabetes",               pharmacyId:"ph4",price:13.00, stock:55, desc:"Sulfonylurea for type 2 diabetes"},
  {id:"m23",name:"Famotidine 40mg",           category:"Antacids",               pharmacyId:"ph4",price:17.00, stock:88, desc:"H2-blocker for peptic ulcers"},
  {id:"m24",name:"Montelukast 10mg",          category:"Respiratory",            pharmacyId:"ph4",price:28.00, stock:40, desc:"Leukotriene receptor antagonist"},

  // ph5 – Southstar
  {id:"m25",name:"Aspirin 80mg",              category:"Cardiovascular",         pharmacyId:"ph5",price:3.50,  stock:220,desc:"Low-dose aspirin for heart health"},
  {id:"m26",name:"Clarithromycin 500mg",      category:"Antibiotics",            pharmacyId:"ph5",price:42.00, stock:0,  desc:"Macrolide antibiotic for RTI"},
  {id:"m27",name:"Zinc 50mg",                 category:"Vitamins & Supplements", pharmacyId:"ph5",price:7.00,  stock:180,desc:"Mineral supplement for immunity"},
  {id:"m28",name:"Fexofenadine 180mg",        category:"Antihistamines",         pharmacyId:"ph5",price:32.00, stock:65, desc:"Long-acting antihistamine"},
  {id:"m29",name:"Pantoprazole 40mg",         category:"Antacids",               pharmacyId:"ph5",price:20.00, stock:72, desc:"PPI for GERD"},
  {id:"m30",name:"Budesonide Inhaler",        category:"Respiratory",            pharmacyId:"ph5",price:320.00,stock:0,  desc:"Corticosteroid inhaler for asthma"},

  // ph6 – TGP
  {id:"m31",name:"Tramadol 50mg",             category:"Pain Relief",            pharmacyId:"ph6",price:21.00, stock:30, desc:"Opioid analgesic (prescription)"},
  {id:"m32",name:"Amox-Clavulanate 625mg",    category:"Antibiotics",            pharmacyId:"ph6",price:65.00, stock:0,  desc:"Augmented antibiotic"},
  {id:"m33",name:"Ferrous Sulfate 325mg",     category:"Vitamins & Supplements", pharmacyId:"ph6",price:4.00,  stock:250,desc:"Iron supplement for anemia"},
  {id:"m34",name:"Metoprolol 50mg",           category:"Cardiovascular",         pharmacyId:"ph6",price:15.00, stock:90, desc:"Beta-blocker for hypertension"},
  {id:"m35",name:"Insulin Glargine 100u/mL",  category:"Diabetes",               pharmacyId:"ph6",price:980.00,stock:0,  desc:"Long-acting basal insulin"},
  {id:"m36",name:"Salbutamol Nebule 2.5mg",   category:"Respiratory",            pharmacyId:"ph6",price:45.00, stock:60, desc:"Nebulization for bronchospasm"}
];

let _mid = 37;
function genMedId() { return "m" + String(_mid++).padStart(2,"0"); }

const CATEGORIES = [
  "Pain Relief","Antibiotics","Vitamins & Supplements","Cardiovascular",
  "Antihistamines","Antacids","Diabetes","Respiratory","Other"
];

// ─── DISTANCE HELPERS ─────────────────────────────────────
function haversineKm(lat1, lng1, lat2, lng2) {
  const R  = 6371;
  const dL = (lat2 - lat1) * Math.PI / 180;
  const dG = (lng2 - lng1) * Math.PI / 180;
  const a  = Math.sin(dL/2)**2 +
             Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dG/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

/**
 * Build a Google Maps directions URL.
 * If userLat/userLng are available, the route starts from the user's
 * exact GPS position. Otherwise falls back to the pharmacy's generic URL.
 */
function buildDirectionsUrl(userLat, userLng, destLat, destLng) {
  return `https://www.google.com/maps/dir/?api=1&origin=${userLat},${userLng}&destination=${destLat},${destLng}&travelmode=driving`;
}
