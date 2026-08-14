import pg from "pg";
import dotenv from "dotenv";
dotenv.config();

const { Pool } = pg;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// ─── Test connection ───────────────────────────────────────────────
pool.connect((err, client, release) => {
  if (err) {
    console.error("❌ Database connection failed:", err.message);
    return;
  }
  release();
  console.log("✓ Connected to PostgreSQL");
});

// ─── Create all tables ────────────────────────────────────────────
export async function createTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      full_name             TEXT NOT NULL,
      email                 TEXT UNIQUE NOT NULL,
      password_hash         TEXT NOT NULL,
      role                  TEXT NOT NULL CHECK (role IN ('user','doctor')),
      license_number        TEXT UNIQUE,

      -- Doctor profile fields
      specialty             TEXT[],
      bio                   TEXT DEFAULT '',
      clinic_name           TEXT DEFAULT '',
      clinic_address        TEXT DEFAULT '',
      fee                   INTEGER DEFAULT 0,
      teleconsult           BOOLEAN DEFAULT true,
      in_person             BOOLEAN DEFAULT false,
      languages             TEXT[] DEFAULT ARRAY['English'],
      photo                 TEXT,
      verified              BOOLEAN DEFAULT false,
      under_review          BOOLEAN DEFAULT false,
      profile_complete      BOOLEAN DEFAULT false,
      emergency_available   BOOLEAN DEFAULT false,
      availability          JSONB DEFAULT '{}',
      rating                NUMERIC(3,1) DEFAULT 0,
      review_count          INTEGER DEFAULT 0,
      pending_penalty_total INTEGER DEFAULT 0,

      -- Patient profile fields
      phone                 TEXT DEFAULT '',
      location              TEXT DEFAULT '',
      date_of_birth         TEXT DEFAULT '',
      gender                TEXT DEFAULT '',
      blood_type            TEXT DEFAULT '',
      allergies             TEXT DEFAULT '',
      existing_conditions   TEXT DEFAULT '',
      subscription          TEXT DEFAULT 'free',

      created_at            TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      patient_id        UUID NOT NULL REFERENCES users(id),
      patient_name      TEXT NOT NULL,
      patient_email     TEXT NOT NULL,
      doctor_id         UUID NOT NULL REFERENCES users(id),
      doctor_name       TEXT NOT NULL,
      doctor_licence    TEXT,
      specialty         TEXT DEFAULT 'General Practitioner',
      type              TEXT NOT NULL CHECK (type IN ('teleconsult','inperson')),
      scheduled_date    TEXT NOT NULL,
      scheduled_time    TEXT NOT NULL,
      reason            TEXT DEFAULT '',
      status            TEXT DEFAULT 'confirmed' CHECK (status IN ('confirmed','pending','completed','cancelled')),
      fee               INTEGER DEFAULT 0,
      is_emergency      BOOLEAN DEFAULT false,
      cancellable       BOOLEAN DEFAULT true,
      cancelled_by      TEXT,
      cancel_note       TEXT DEFAULT '',
      refund_pct        INTEGER DEFAULT 100,
      charge_pct        INTEGER DEFAULT 0,
      doctor_charge_pct INTEGER DEFAULT 0,
      doctor_charge_amt INTEGER DEFAULT 0,
      doctor_notes      TEXT DEFAULT '',
      patient_rating    INTEGER CHECK (patient_rating BETWEEN 1 AND 5),
      patient_comment   TEXT DEFAULT '',
      created_at        TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS penalties (
      id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      doctor_id       UUID NOT NULL REFERENCES users(id),
      appointment_id  UUID NOT NULL REFERENCES appointments(id),
      patient_name    TEXT NOT NULL,
      scheduled_date  TEXT NOT NULL,
      amount          INTEGER NOT NULL,
      pct             INTEGER NOT NULL,
      reason          TEXT NOT NULL,
      created_at      TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS reports (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      reporter_id UUID NOT NULL REFERENCES users(id),
      category    TEXT NOT NULL,
      details     TEXT NOT NULL,
      context     TEXT DEFAULT '',
      status      TEXT DEFAULT 'pending',
      created_at  TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token       TEXT NOT NULL UNIQUE,
      created_at  TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  console.log("✓ Tables created (or already exist)");
}

// ─── Helper — convert DB row (snake_case) to API object (camelCase) ──
export function rowToUser(row) {
  if (!row) return null;
  return {
    id:                  row.id,
    fullName:            row.full_name,
    email:               row.email,
    role:                row.role,
    licenseNumber:       row.license_number,
    specialty:           row.specialty || [],
    bio:                 row.bio || "",
    clinicName:          row.clinic_name || "",
    clinicAddress:       row.clinic_address || "",
    fee:                 row.fee || 0,
    teleconsult:         row.teleconsult,
    inPerson:            row.in_person,
    languages:           row.languages || ["English"],
    photo:               row.photo,
    verified:            row.verified,
    underReview:         row.under_review,
    profileComplete:     row.profile_complete,
    emergencyAvailable:  row.emergency_available,
    availability:        row.availability || {},
    rating:              parseFloat(row.rating) || 0,
    reviewCount:         row.review_count || 0,
    pendingPenaltyTotal: row.pending_penalty_total || 0,
    phone:               row.phone || "",
    location:            row.location || "",
    dateOfBirth:         row.date_of_birth || "",
    gender:              row.gender || "",
    bloodType:           row.blood_type || "",
    allergies:           row.allergies || "",
    existingConditions:  row.existing_conditions || "",
    subscription:        row.subscription || "free",
    createdAt:           row.created_at,
  };
}

export function rowToAppointment(row) {
  if (!row) return null;
  return {
    id:              row.id,
    patientId:       row.patient_id,
    patientName:     row.patient_name,
    patientEmail:    row.patient_email,
    doctorId:        row.doctor_id,
    doctorName:      row.doctor_name,
    doctorLicence:   row.doctor_licence,
    specialty:       row.specialty,
    type:            row.type,
    scheduledDate:   row.scheduled_date,
    scheduledTime:   row.scheduled_time,
    reason:          row.reason || "",
    status:          row.status,
    fee:             row.fee || 0,
    isEmergency:     row.is_emergency,
    cancellable:     row.cancellable,
    cancelledBy:     row.cancelled_by,
    cancelNote:      row.cancel_note || "",
    refundPct:       row.refund_pct,
    chargePct:       row.charge_pct,
    doctorChargePct: row.doctor_charge_pct,
    doctorChargeAmt: row.doctor_charge_amt,
    doctorNotes:     row.doctor_notes || "",
    patientRating:   row.patient_rating,
    patientComment:  row.patient_comment || "",
    createdAt:       row.created_at,
  };
}