BEGIN;
CREATE SCHEMA IF NOT EXISTS care;
REVOKE ALL ON SCHEMA care FROM PUBLIC;
SET LOCAL search_path TO care;

-- CreateEnum
CREATE TYPE "ProviderStatus" AS ENUM ('draft', 'published', 'inactive');

-- CreateEnum
CREATE TYPE "ProviderKind" AS ENUM ('doctors', 'hospitals');

-- CreateEnum
CREATE TYPE "Delivery" AS ENUM ('disabled', 'queued', 'sending', 'sent', 'failed');

-- CreateTable
CREATE TABLE "roles" (
    "name" TEXT NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("name")
);

-- CreateTable
CREATE TABLE "users" (
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "salt" TEXT NOT NULL,
    "otpEncrypted" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("username")
);

-- CreateTable
CREATE TABLE "staff_profiles" (
    "username" TEXT NOT NULL,
    "role" TEXT NOT NULL,

    CONSTRAINT "staff_profiles_pkey" PRIMARY KEY ("username")
);

-- CreateTable
CREATE TABLE "sessions" (
    "digest" TEXT NOT NULL,
    "actor" TEXT NOT NULL,
    "expires" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("digest")
);

-- CreateTable
CREATE TABLE "limits" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "expires" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "limits_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "cities" (
    "name" TEXT NOT NULL,

    CONSTRAINT "cities_pkey" PRIMARY KEY ("name")
);

-- CreateTable
CREATE TABLE "specialties" (
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "specialties_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "providers" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "ProviderKind" NOT NULL,
    "status" "ProviderStatus" NOT NULL DEFAULT 'draft',
    "city" TEXT NOT NULL,
    "languages" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "methods" TEXT NOT NULL,
    "availability" TEXT NOT NULL,
    "fee" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "contact" TEXT NOT NULL,

    CONSTRAINT "providers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "provider_checks" (
    "providerId" UUID NOT NULL,
    "registration" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "checked" DATE,
    "expires" DATE,
    "reviewer" TEXT,

    CONSTRAINT "provider_checks_pkey" PRIMARY KEY ("providerId")
);

-- CreateTable
CREATE TABLE "doctors" (
    "id" UUID NOT NULL,
    "qualification" TEXT NOT NULL,
    "externalAffiliation" TEXT NOT NULL,

    CONSTRAINT "doctors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hospitals" (
    "id" UUID NOT NULL,
    "facilities" TEXT NOT NULL,

    CONSTRAINT "hospitals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "doctor_hospitals" (
    "doctorId" UUID NOT NULL,
    "hospitalId" UUID NOT NULL,

    CONSTRAINT "doctor_hospitals_pkey" PRIMARY KEY ("doctorId","hospitalId")
);

-- CreateTable
CREATE TABLE "doctor_specialties" (
    "doctorId" UUID NOT NULL,
    "slug" TEXT NOT NULL,

    CONSTRAINT "doctor_specialties_pkey" PRIMARY KEY ("doctorId","slug")
);

-- CreateTable
CREATE TABLE "hospital_specialties" (
    "hospitalId" UUID NOT NULL,
    "slug" TEXT NOT NULL,

    CONSTRAINT "hospital_specialties_pkey" PRIMARY KEY ("hospitalId","slug")
);

-- CreateTable
CREATE TABLE "enquiries" (
    "reference" TEXT NOT NULL,
    "requestId" UUID NOT NULL,
    "requestDigest" TEXT NOT NULL,
    "created" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "country" CHAR(2) NOT NULL,
    "phone" TEXT NOT NULL,
    "dial" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "time" TEXT NOT NULL,
    "timezone" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "arrival" DATE,
    "city" TEXT,
    "service" TEXT,
    "providerId" UUID,
    "providerName" TEXT NOT NULL,

    CONSTRAINT "enquiries_pkey" PRIMARY KEY ("reference")
);

-- CreateTable
CREATE TABLE "consents" (
    "reference" TEXT NOT NULL,
    "accepted" BOOLEAN NOT NULL,
    "version" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "consents_pkey" PRIMARY KEY ("reference","accepted")
);

-- CreateTable
CREATE TABLE "patient_cases" (
    "reference" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'New',
    "assigned" TEXT,
    "nextAction" DATE,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "patient_cases_pkey" PRIMARY KEY ("reference")
);

-- CreateTable
CREATE TABLE "case_history" (
    "reference" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actor" TEXT,
    "assigned" TEXT,
    "status" TEXT NOT NULL,
    "nextAction" DATE,

    CONSTRAINT "case_history_pkey" PRIMARY KEY ("reference","version")
);

-- CreateTable
CREATE TABLE "notifications" (
    "reference" TEXT NOT NULL,
    "state" "Delivery" NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("reference")
);

-- CreateTable
CREATE TABLE "website_content" (
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,

    CONSTRAINT "website_content_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "service_packages" (
    "position" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,

    CONSTRAINT "service_packages_pkey" PRIMARY KEY ("position")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" BIGSERIAL NOT NULL,
    "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actor" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "subject" TEXT NOT NULL,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sessions_expires_idx" ON "sessions"("expires");

-- CreateIndex
CREATE INDEX "limits_expires_idx" ON "limits"("expires");

-- CreateIndex
CREATE UNIQUE INDEX "specialties_name_key" ON "specialties"("name");

-- CreateIndex
CREATE INDEX "providers_status_kind_city_idx" ON "providers"("status", "kind", "city");

-- CreateIndex
CREATE INDEX "provider_checks_expires_idx" ON "provider_checks"("expires");

-- CreateIndex
CREATE INDEX "doctor_hospitals_hospitalId_idx" ON "doctor_hospitals"("hospitalId");

-- CreateIndex
CREATE INDEX "doctor_specialties_slug_idx" ON "doctor_specialties"("slug");

-- CreateIndex
CREATE INDEX "hospital_specialties_slug_idx" ON "hospital_specialties"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "enquiries_requestId_key" ON "enquiries"("requestId");

-- CreateIndex
CREATE INDEX "enquiries_created_idx" ON "enquiries"("created");

-- CreateIndex
CREATE INDEX "patient_cases_assigned_status_nextAction_idx" ON "patient_cases"("assigned", "status", "nextAction");

-- CreateIndex
CREATE INDEX "notifications_state_idx" ON "notifications"("state");

-- CreateIndex
CREATE INDEX "audit_logs_subject_at_idx" ON "audit_logs"("subject", "at");

-- AddForeignKey
ALTER TABLE "staff_profiles" ADD CONSTRAINT "staff_profiles_username_fkey" FOREIGN KEY ("username") REFERENCES "users"("username") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_profiles" ADD CONSTRAINT "staff_profiles_role_fkey" FOREIGN KEY ("role") REFERENCES "roles"("name") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_actor_fkey" FOREIGN KEY ("actor") REFERENCES "users"("username") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "providers" ADD CONSTRAINT "providers_city_fkey" FOREIGN KEY ("city") REFERENCES "cities"("name") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provider_checks" ADD CONSTRAINT "provider_checks_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provider_checks" ADD CONSTRAINT "provider_checks_reviewer_fkey" FOREIGN KEY ("reviewer") REFERENCES "staff_profiles"("username") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doctors" ADD CONSTRAINT "doctors_id_fkey" FOREIGN KEY ("id") REFERENCES "providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hospitals" ADD CONSTRAINT "hospitals_id_fkey" FOREIGN KEY ("id") REFERENCES "providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doctor_hospitals" ADD CONSTRAINT "doctor_hospitals_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "doctors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doctor_hospitals" ADD CONSTRAINT "doctor_hospitals_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "hospitals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doctor_specialties" ADD CONSTRAINT "doctor_specialties_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "doctors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doctor_specialties" ADD CONSTRAINT "doctor_specialties_slug_fkey" FOREIGN KEY ("slug") REFERENCES "specialties"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hospital_specialties" ADD CONSTRAINT "hospital_specialties_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "hospitals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hospital_specialties" ADD CONSTRAINT "hospital_specialties_slug_fkey" FOREIGN KEY ("slug") REFERENCES "specialties"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_city_fkey" FOREIGN KEY ("city") REFERENCES "cities"("name") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_service_fkey" FOREIGN KEY ("service") REFERENCES "specialties"("slug") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "providers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consents" ADD CONSTRAINT "consents_reference_fkey" FOREIGN KEY ("reference") REFERENCES "enquiries"("reference") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_cases" ADD CONSTRAINT "patient_cases_reference_fkey" FOREIGN KEY ("reference") REFERENCES "enquiries"("reference") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_cases" ADD CONSTRAINT "patient_cases_assigned_fkey" FOREIGN KEY ("assigned") REFERENCES "staff_profiles"("username") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_history" ADD CONSTRAINT "case_history_reference_fkey" FOREIGN KEY ("reference") REFERENCES "patient_cases"("reference") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_history" ADD CONSTRAINT "case_history_actor_fkey" FOREIGN KEY ("actor") REFERENCES "staff_profiles"("username") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_history" ADD CONSTRAINT "case_history_assigned_fkey" FOREIGN KEY ("assigned") REFERENCES "staff_profiles"("username") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_reference_fkey" FOREIGN KEY ("reference") REFERENCES "enquiries"("reference") ON DELETE RESTRICT ON UPDATE CASCADE;


ALTER TABLE patient_cases ADD CONSTRAINT case_status CHECK (status IN ('New', 'Contacted', 'Comparing options', 'Coordinating visit', 'Follow-up', 'Closed', 'Withdrawn'));
ALTER TABLE patient_cases ADD CONSTRAINT case_version CHECK (version > 0);
ALTER TABLE enquiries ADD CONSTRAINT callback_phone CHECK (channel <> 'Phone' OR length(phone) > 0);

INSERT INTO roles (name) VALUES ('admin'), ('coordinator');
INSERT INTO cities (name) VALUES
('Ahmedabad'),
('Vadodara'),
('Surat'),
('Rajkot'),
('Gandhinagar'),
('Anand');
INSERT INTO specialties (slug,name) VALUES
('dentistry', 'Dentistry'),
('ophthalmology', 'Ophthalmology'),
('orthopaedics', 'Orthopaedics'),
('cardiology', 'Cardiology'),
('health-checkups', 'Health checkups'),
('dermatology', 'Dermatology'),
('neurology', 'Neurology'),
('oncology', 'Oncology'),
('physiotherapy', 'Physiotherapy'),
('general-medicine', 'General medicine'),
('general-surgery', 'General surgery'),
('gynaecology', 'Gynaecology');
INSERT INTO service_packages (position,title,description) VALUES
('1', 'Consultation planning', 'Help finding a provider, checking availability and arranging a first consultation.'),
('2', 'Visit coordination', 'A single point of contact for appointments, provider estimates and changes to your itinerary.'),
('3', 'Family support', 'Coordination for a parent or relative, with updates shared only with their permission.');

-- No Supabase Data API grants. Only the server connects to this schema.
REVOKE ALL ON ALL TABLES IN SCHEMA care FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA care FROM PUBLIC;
DO $permissions$
DECLARE api_role text;
BEGIN
  FOR api_role IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role') LOOP
    EXECUTE format('REVOKE ALL ON SCHEMA care FROM %I',api_role);
    EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA care FROM %I',api_role);
  END LOOP;
END $permissions$;
COMMIT;
