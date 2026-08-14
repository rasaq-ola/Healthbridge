import express      from "express";
import cors         from "cors";
import cookieParser from "cookie-parser";
import bcrypt       from "bcryptjs";
import jwt          from "jsonwebtoken";
import dotenv       from "dotenv";
import { pool, createTables, rowToUser, rowToAppointment } from "./db.js";

dotenv.config();

const app  = express();
const PORT = process.env.PORT || 5000;

const JWT_SECRET     = process.env.JWT_SECRET     || "hb_access_secret_dev";
const REFRESH_SECRET = process.env.REFRESH_SECRET || "hb_refresh_secret_dev";

const AUTO_VERIFIED = ["rasaqola196@gmail.com", "rasaqola20@gmail.com"];

app.use(cors({ origin: "http://localhost:3000", credentials: true }));
app.use(express.json({ limit: "10mb" }));
app.use(cookieParser());

// ─── Auth helpers ─────────────────────────────────────────────────
const signAccess  = (userId, role) =>
  jwt.sign({ userId, role }, JWT_SECRET,     { expiresIn: "7d" });
const signRefresh = (userId) =>
  jwt.sign({ userId },       REFRESH_SECRET, { expiresIn: "7d" });

function authMiddleware(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer "))
    return res.status(401).json({ error: "No token", code: "NO_TOKEN" });
  try {
    const decoded = jwt.verify(auth.split(" ")[1], JWT_SECRET);
    req.userId = decoded.userId;
    req.role   = decoded.role;
    next();
  } catch (e) {
    const code = e.name === "TokenExpiredError" ? "TOKEN_EXPIRED" : "INVALID_TOKEN";
    res.status(401).json({ error: e.message, code });
  }
}

async function loadUser(req, res, next) {
  try {
    const { rows } = await pool.query("SELECT * FROM users WHERE id = $1", [req.userId]);
    if (!rows[0]) return res.status(401).json({ error: "User not found" });
    req.user = rowToUser(rows[0]);
    next();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

const auth = [authMiddleware, loadUser];

// ════════════════════════════════════════════════════════════════
// AUTH ROUTES
// ════════════════════════════════════════════════════════════════

app.post("/api/auth/register", async (req, res) => {
  const { fullName, email, password, role = "user", licenseNumber } = req.body;

  if (!fullName?.trim())   return res.status(422).json({ error: "Full name is required" });
  if (!email?.trim())      return res.status(422).json({ error: "Email is required" });
  if (!password)           return res.status(422).json({ error: "Password is required" });
  if (password.length < 8) return res.status(422).json({ error: "Password must be at least 8 characters" });

  const normalEmail = email.toLowerCase().trim();

  try {
    const existing = await pool.query("SELECT id, role FROM users WHERE email = $1", [normalEmail]);
    if (existing.rows[0]) {
      if (existing.rows[0].role !== role)
        return res.status(409).json({
          error: `This email is already registered as a ${existing.rows[0].role}. Please sign in as a ${existing.rows[0].role}.`
        });
      return res.status(409).json({ error: "Email already registered" });
    }

    if (role === "doctor") {
      if (!licenseNumber?.trim())
        return res.status(422).json({ error: "License number is required for doctors" });
      const licCheck = await pool.query(
        "SELECT id FROM users WHERE license_number = $1", [licenseNumber.trim()]
      );
      if (licCheck.rows[0])
        return res.status(409).json({ error: "This licence number is already registered to another doctor." });
    }

    const passwordHash   = await bcrypt.hash(password, 12);
    const isAutoVerified = role === "doctor" && AUTO_VERIFIED.includes(normalEmail);

    const { rows } = await pool.query(`
      INSERT INTO users (full_name, email, password_hash, role, license_number, verified, under_review)
      VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *
    `, [
      fullName.trim(), normalEmail, passwordHash, role,
      role === "doctor" ? licenseNumber?.trim() : null,
      role === "doctor" ? isAutoVerified : true,
      role === "doctor" ? !isAutoVerified : false,
    ]);

    const user = rowToUser(rows[0]);
    console.log(`✓ Registered: ${user.email} as ${user.role}${isAutoVerified ? " (auto-verified)" : ""}`);
    res.status(201).json({ message: "Account created", user });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password, role: attemptedRole } = req.body;
  if (!email || !password)
    return res.status(422).json({ error: "Email and password required" });

  try {
    const { rows } = await pool.query(
      "SELECT * FROM users WHERE email = $1", [email.toLowerCase().trim()]
    );
    const row = rows[0];
    if (!row) return res.status(401).json({ error: "Invalid email or password" });

    if (attemptedRole && row.role !== attemptedRole)
      return res.status(403).json({
        error: `This account is registered as a ${row.role}. Please sign in as a ${row.role}.`,
        correctRole: row.role,
      });

    const valid = await bcrypt.compare(password, row.password_hash);
    if (!valid) return res.status(401).json({ error: "Invalid email or password" });

    const user         = rowToUser(row);
    const accessToken  = signAccess(user.id, user.role);
    const refreshToken = signRefresh(user.id);

    await pool.query(
      "INSERT INTO refresh_tokens (user_id, token) VALUES ($1,$2)",
      [user.id, refreshToken]
    );

    res.cookie("refreshToken", refreshToken, {
      httpOnly:true, secure:false, sameSite:"strict",
      maxAge: 7*24*60*60*1000,
    });

    console.log(`✓ Login: ${user.email} (${user.role})`);
    res.json({ accessToken, user });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/auth/refresh", async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) return res.status(401).json({ error: "No refresh token" });

  try {
    const decoded = jwt.verify(token, REFRESH_SECRET);
    const { rows: tokenRows } = await pool.query(
      "SELECT * FROM refresh_tokens WHERE token=$1 AND user_id=$2",
      [token, decoded.userId]
    );
    if (!tokenRows[0]) return res.status(401).json({ error: "Invalid refresh token" });

    const { rows } = await pool.query("SELECT * FROM users WHERE id=$1", [decoded.userId]);
    if (!rows[0]) return res.status(401).json({ error: "User not found" });

    const user       = rowToUser(rows[0]);
    const newAccess  = signAccess(user.id, user.role);
    const newRefresh = signRefresh(user.id);

    await pool.query("DELETE FROM refresh_tokens WHERE token=$1", [token]);
    await pool.query("INSERT INTO refresh_tokens (user_id, token) VALUES ($1,$2)", [user.id, newRefresh]);

    res.cookie("refreshToken", newRefresh, {
      httpOnly:true, secure:false, sameSite:"strict",
      maxAge:7*24*60*60*1000,
    });
    res.json({ accessToken: newAccess, user });
  } catch {
    res.status(401).json({ error: "Invalid refresh token" });
  }
});

app.post("/api/auth/logout", async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (token) await pool.query("DELETE FROM refresh_tokens WHERE token=$1", [token]).catch(()=>{});
  res.clearCookie("refreshToken");
  res.json({ message: "Logged out" });
});

app.get("/api/auth/me", ...auth, (req, res) => res.json(req.user));

// ════════════════════════════════════════════════════════════════
// DOCTORS
// ════════════════════════════════════════════════════════════════

app.get("/api/doctors", async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM users WHERE role='doctor' ORDER BY created_at DESC"
    );
    res.json(rows.map(rowToUser));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get("/api/doctors/:id", async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM users WHERE id=$1 AND role='doctor'", [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: "Doctor not found" });
    res.json(rowToUser(rows[0]));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put("/api/doctors/profile", ...auth, async (req, res) => {
  if (req.user.role !== "doctor")
    return res.status(403).json({ error: "Doctors only" });

  const { bio, specialty, clinicName, clinicAddress, fee,
          teleconsult, inPerson, languages, photo, emergencyAvailable } = req.body;

  const isComplete = (bio?.trim().length > 0) && (specialty?.length > 0);

  try {
    const { rows } = await pool.query(`
      UPDATE users SET
        bio                 = COALESCE($1,  bio),
        specialty           = COALESCE($2,  specialty),
        clinic_name         = COALESCE($3,  clinic_name),
        clinic_address      = COALESCE($4,  clinic_address),
        fee                 = COALESCE($5,  fee),
        teleconsult         = COALESCE($6,  teleconsult),
        in_person           = COALESCE($7,  in_person),
        languages           = COALESCE($8,  languages),
        photo               = COALESCE($9,  photo),
        emergency_available = COALESCE($10, emergency_available),
        profile_complete    = CASE WHEN $11 THEN true ELSE profile_complete END
      WHERE id=$12 RETURNING *
    `, [
      bio??null, specialty??null, clinicName??null,
      clinicAddress??null, fee??null, teleconsult??null,
      inPerson??null, languages??null, photo??null,
      emergencyAvailable??null, isComplete, req.user.id,
    ]);

    const updated = rowToUser(rows[0]);
    console.log(`✓ Profile updated: ${updated.email}`);
    res.json(updated);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put("/api/doctors/availability", ...auth, async (req, res) => {
  if (req.user.role !== "doctor")
    return res.status(403).json({ error: "Doctors only" });
  try {
    await pool.query(
      "UPDATE users SET availability=$1 WHERE id=$2",
      [JSON.stringify(req.body.availability || {}), req.user.id]
    );
    console.log(`✓ Availability updated: ${req.user.email}`);
    res.json({ availability: req.body.availability });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get("/api/doctors/:id/availability", async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT availability FROM users WHERE id=$1 AND role='doctor'", [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: "Doctor not found" });
    res.json({ availability: rows[0].availability || {} });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ════════════════════════════════════════════════════════════════
// APPOINTMENTS
// ════════════════════════════════════════════════════════════════

app.post("/api/appointments", ...auth, async (req, res) => {
  if (req.user.role !== "user")
    return res.status(403).json({ error: "Only patients can book appointments" });

  const { doctorId, type, scheduledDate, scheduledTime, reason, isEmergency } = req.body;

  if (!doctorId || !type || !scheduledDate || !scheduledTime)
    return res.status(422).json({ error: "doctorId, type, scheduledDate and scheduledTime are required" });

  try {
    const { rows: docRows } = await pool.query(
      "SELECT * FROM users WHERE id=$1 AND role='doctor'", [doctorId]
    );
    const doctor = docRows[0] ? rowToUser(docRows[0]) : null;
    if (!doctor) return res.status(404).json({ error: "Doctor not found" });

    if (doctor.underReview && !isEmergency)
      return res.status(403).json({ error: "This doctor is still under review and cannot be booked yet." });

    if (!isEmergency) {
      const bookDate = new Date(scheduledDate);
      const today    = new Date(); today.setHours(0,0,0,0);
      const diffDays = Math.floor((bookDate - today) / 86400000);
      if (diffDays < 3)
        return res.status(422).json({ error: "Appointments must be booked at least 3 days in advance." });

      if (doctor.availability) {
        const dayNames = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
        const dayName  = dayNames[new Date(scheduledDate).getDay()];
        if (!doctor.availability[dayName]?.[scheduledTime])
          return res.status(409).json({
            error: `Dr. ${doctor.fullName} is not available on ${dayName} at ${scheduledTime}.`
          });
      }
    }

    const fee = isEmergency ? (doctor.fee ? doctor.fee * 3 : 15000) : (doctor.fee || 0);

    const { rows } = await pool.query(`
      INSERT INTO appointments (
        patient_id, patient_name, patient_email,
        doctor_id,  doctor_name,  doctor_licence, specialty,
        type, scheduled_date, scheduled_time, reason,
        fee, is_emergency, cancellable
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
      RETURNING *
    `, [
      req.user.id, req.user.fullName, req.user.email,
      doctor.id, doctor.fullName, doctor.licenseNumber,
      doctor.specialty?.[0] || "General Practitioner",
      type, scheduledDate, scheduledTime, reason || "",
      fee, !!isEmergency, !isEmergency,
    ]);

    const appt = rowToAppointment(rows[0]);
    console.log(`✓ Booked: ${req.user.fullName} → ${doctor.fullName} on ${scheduledDate} ${scheduledTime}${isEmergency?" [EMERGENCY]":""}`);
    res.status(201).json(appt);

  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get("/api/appointments", ...auth, async (req, res) => {
  try {
    const field = req.user.role === "doctor" ? "doctor_id" : "patient_id";
    const { rows } = await pool.query(
      `SELECT * FROM appointments WHERE ${field}=$1 ORDER BY created_at DESC`,
      [req.user.id]
    );
    res.json(rows.map(rowToAppointment));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put("/api/appointments/:id/cancel", ...auth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM appointments WHERE id=$1 AND patient_id=$2",
      [req.params.id, req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: "Appointment not found" });
    const appt = rowToAppointment(rows[0]);

    if (appt.isEmergency)
      return res.status(403).json({ error: "Emergency appointments cannot be cancelled." });
    if (!["confirmed","pending"].includes(appt.status))
      return res.status(409).json({ error: "Cannot cancel this appointment" });

    const daysAway = Math.floor((new Date(appt.scheduledDate) - new Date().setHours(0,0,0,0)) / 86400000);
    if (daysAway <= 0)
      return res.status(403).json({ error: "Cannot cancel on the day of the appointment." });

    let refundPct=100, chargePct=0, message="";
    if      (daysAway===1) { refundPct=100; chargePct=0;  message="Cancelled 1 day before — full refund."; }
    else if (daysAway===2) { refundPct=75;  chargePct=25; message="Cancelled 2 days before — 25% fee applied."; }
    else if (daysAway===3) { refundPct=85;  chargePct=15; message="Cancelled 3 days before — 15% fee applied."; }
    else                   { refundPct=100; chargePct=0;  message="Cancelled more than 3 days before — full refund."; }

    const { rows: updated } = await pool.query(`
      UPDATE appointments SET status='cancelled', refund_pct=$1, charge_pct=$2, cancel_note=$3
      WHERE id=$4 RETURNING *
    `, [refundPct, chargePct, message, req.params.id]);

    res.json({ ...rowToAppointment(updated[0]), message });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put("/api/appointments/:id/doctor-cancel", ...auth, async (req, res) => {
  if (req.user.role !== "doctor")
    return res.status(403).json({ error: "Doctors only" });

  try {
    const { rows } = await pool.query(
      "SELECT * FROM appointments WHERE id=$1 AND doctor_id=$2",
      [req.params.id, req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: "Appointment not found" });
    const appt = rowToAppointment(rows[0]);

    if (appt.isEmergency)
      return res.status(403).json({ error: "Emergency appointments cannot be cancelled by the doctor." });
    if (!["confirmed","pending"].includes(appt.status))
      return res.status(409).json({ error: "Cannot cancel this appointment" });

    const daysAway = Math.floor((new Date(appt.scheduledDate) - new Date().setHours(0,0,0,0)) / 86400000);
    const fee      = appt.fee || 0;

    let chargePct=0, chargeAmt=0, message="";
    if      (daysAway<=0)   { chargePct=100; chargeAmt=fee;                  message="Same-day — full fee forfeited."; }
    else if (daysAway===1)  { chargePct=75;  chargeAmt=Math.round(fee*.75);  message="1 day before — 75% penalty."; }
    else if (daysAway===2)  { chargePct=50;  chargeAmt=Math.round(fee*.50);  message="2 days before — 50% penalty."; }
    else if (daysAway===3)  { chargePct=25;  chargeAmt=Math.round(fee*.25);  message="3 days before — 25% penalty."; }
    else if (daysAway<=7)   { chargePct=10;  chargeAmt=Math.round(fee*.10);  message="4–7 days before — 10% penalty."; }
    else                    { chargePct=0;   chargeAmt=0;                     message="More than 7 days before — no penalty."; }

    const { rows: updated } = await pool.query(`
      UPDATE appointments
      SET status='cancelled', cancelled_by='doctor',
          doctor_charge_pct=$1, doctor_charge_amt=$2, cancel_note=$3
      WHERE id=$4 RETURNING *
    `, [chargePct, chargeAmt, message, req.params.id]);

    if (chargeAmt > 0) {
      await pool.query(`
        INSERT INTO penalties (doctor_id, appointment_id, patient_name, scheduled_date, amount, pct, reason)
        VALUES ($1,$2,$3,$4,$5,$6,$7)
      `, [req.user.id, appt.id, appt.patientName, appt.scheduledDate, chargeAmt, chargePct, message]);

      await pool.query(
        "UPDATE users SET pending_penalty_total = pending_penalty_total + $1 WHERE id=$2",
        [chargeAmt, req.user.id]
      );
    }

    console.log(`✗ Doctor cancelled: ${req.user.email} → ${appt.patientName} | Charge: ${chargePct}% (₦${chargeAmt})`);
    res.json({ ...rowToAppointment(updated[0]), message, chargePct, chargeAmt, daysAway });

  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put("/api/appointments/:id/notes", ...auth, async (req, res) => {
  if (req.user.role !== "doctor")
    return res.status(403).json({ error: "Doctors only" });
  try {
    const { rows } = await pool.query(`
      UPDATE appointments SET doctor_notes=$1, status='completed'
      WHERE id=$2 AND doctor_id=$3 RETURNING *
    `, [req.body.notes || "", req.params.id, req.user.id]);
    if (!rows[0]) return res.status(404).json({ error: "Not found" });
    res.json(rowToAppointment(rows[0]));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put("/api/appointments/:id/confirm", ...auth, async (req, res) => {
  if (req.user.role !== "doctor")
    return res.status(403).json({ error: "Doctors only" });
  try {
    const { rows } = await pool.query(`
      UPDATE appointments SET status='confirmed'
      WHERE id=$1 AND doctor_id=$2 RETURNING *
    `, [req.params.id, req.user.id]);
    if (!rows[0]) return res.status(404).json({ error: "Not found" });
    res.json(rowToAppointment(rows[0]));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/appointments/:id/review", ...auth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM appointments WHERE id=$1 AND patient_id=$2",
      [req.params.id, req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: "Appointment not found" });
    const appt = rowToAppointment(rows[0]);

    if (appt.status !== "completed")
      return res.status(409).json({ error: "Can only review completed appointments" });
    if (appt.patientRating)
      return res.status(409).json({ error: "Already reviewed" });

    const { rating, comment } = req.body;
    if (!rating || rating < 1 || rating > 5)
      return res.status(422).json({ error: "Rating must be between 1 and 5" });

    const { rows: updated } = await pool.query(`
      UPDATE appointments SET patient_rating=$1, patient_comment=$2
      WHERE id=$3 RETURNING *
    `, [rating, comment || "", req.params.id]);

    // Recalculate doctor average
    const { rows: reviewRows } = await pool.query(
      "SELECT patient_rating FROM appointments WHERE doctor_id=$1 AND patient_rating IS NOT NULL",
      [appt.doctorId]
    );
    const avg = reviewRows.reduce((s,r) => s + r.patient_rating, 0) / reviewRows.length;
    await pool.query(
      "UPDATE users SET rating=$1, review_count=$2 WHERE id=$3",
      [Math.round(avg*10)/10, reviewRows.length, appt.doctorId]
    );

    res.json(rowToAppointment(updated[0]));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ════════════════════════════════════════════════════════════════
// USERS
// ════════════════════════════════════════════════════════════════

app.put("/api/users/me", ...auth, async (req, res) => {
  const { phone, location, dateOfBirth, gender, bloodType, allergies, existingConditions } = req.body;
  try {
    const { rows } = await pool.query(`
      UPDATE users SET
        phone               = COALESCE($1, phone),
        location            = COALESCE($2, location),
        date_of_birth       = COALESCE($3, date_of_birth),
        gender              = COALESCE($4, gender),
        blood_type          = COALESCE($5, blood_type),
        allergies           = COALESCE($6, allergies),
        existing_conditions = COALESCE($7, existing_conditions)
      WHERE id=$8 RETURNING *
    `, [
      phone??null, location??null, dateOfBirth??null, gender??null,
      bloodType??null, allergies??null, existingConditions??null,
      req.user.id,
    ]);
    res.json(rowToUser(rows[0]));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ════════════════════════════════════════════════════════════════
// DEV ONLY — remove before production
// ════════════════════════════════════════════════════════════════
app.post("/api/dev/approve-doctor", async (req, res) => {
  try {
    const { rows } = await pool.query(`
      UPDATE users SET verified=true, under_review=false
      WHERE email=$1 AND role='doctor' RETURNING *
    `, [req.body.email?.toLowerCase().trim()]);
    if (!rows[0]) return res.status(404).json({ error: "Doctor not found" });
    console.log(`✓ Doctor approved: ${rows[0].email}`);
    res.json({ message: "Doctor approved", user: rowToUser(rows[0]) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ─── Health check ─────────────────────────────────────────────────
app.get("/health", async (req, res) => {
  try {
    const [u, a, d, v] = await Promise.all([
      pool.query("SELECT COUNT(*) FROM users"),
      pool.query("SELECT COUNT(*) FROM appointments"),
      pool.query("SELECT COUNT(*) FROM users WHERE role='doctor'"),
      pool.query("SELECT COUNT(*) FROM users WHERE role='doctor' AND NOT under_review"),
    ]);
    res.json({
      status:       "ok",
      users:        parseInt(u.rows[0].count),
      appointments: parseInt(a.rows[0].count),
      doctors:      parseInt(d.rows[0].count),
      verified:     parseInt(v.rows[0].count),
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ─── 404 ──────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

// ─── Start ────────────────────────────────────────────────────────
async function start() {
  try {
    await createTables();
    app.listen(PORT, () => {
      console.log(`
╔══════════════════════════════════════════════╗
║   HealthBridge API — v4 (PostgreSQL)         ║
║   http://localhost:${PORT}                      ║
║   Data persists across restarts ✓            ║
╚══════════════════════════════════════════════╝
      `);
    });
  } catch (err) {
    console.error("Failed to start:", err.message);
    process.exit(1);
  }
}

start();