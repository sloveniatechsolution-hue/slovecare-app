/**
 * Vendor pricing resolution regression tests.
 * Ensures provider-entered `details.pricing` (e.g. doctorDetails.pricing,
 * caretakerDetails.pricing) takes priority over Mongoose top-level schema
 * defaults (`vendor.pricing`), while preserving extra keys like
 * `videoConsultationFee` and `chatConsultationFee`.
 *
 * @format
 */

import type { Vendor } from '../src/api/api';
import {
  consultationFee,
  resolveVendorPricing,
  visitFee,
} from '../src/components/DoctorCard';

describe('vendor pricing resolution', () => {
  it('prefers doctorDetails.pricing over top-level default pricing while keeping video/chat keys', () => {
    const doctor: Vendor = {
      id: 'ven-doct-351340',
      type: 'doctor',
      name: 'Sumanyu Singh',
      pricing: {
        onlineConsultationFee: 400,
        videoConsultationFee: 400,
        chatConsultationFee: 300,
        homeVisitFee: 700,
        clinicVisitFee: 500,
      },
      doctorDetails: {
        pricing: {
          onlineConsultationFee: 300,
          homeVisitFee: 500,
          clinicVisitFee: 400,
        },
      },
    };

    const resolved = resolveVendorPricing(doctor);
    expect(resolved.homeVisitFee).toBe(500);
    expect(resolved.onlineConsultationFee).toBe(300);
    expect(resolved.clinicVisitFee).toBe(400);
    expect(resolved.videoConsultationFee).toBe(400);
    expect(resolved.chatConsultationFee).toBe(300);

    expect(visitFee(doctor)).toBe(500);
    expect(consultationFee(doctor, 'Home Visit')).toBe(500);
    expect(consultationFee(doctor, 'Online Consultation')).toBe(300);
    expect(consultationFee(doctor, 'Clinic Visit')).toBe(400);
  });

  it('prefers caretakerDetails.pricing.perVisit over top-level homeVisitFee default', () => {
    const caretaker: Vendor = {
      id: 'ven-care-337087',
      type: 'caretaker',
      name: 'Darshana',
      pricing: {
        onlineConsultationFee: 400,
        homeVisitFee: 700,
        clinicVisitFee: 500,
      },
      caretakerDetails: {
        pricing: {
          perHour: 140,
          perVisit: 299,
          halfDay: 750,
          fullDay: 1400,
        },
      },
    };

    expect(visitFee(caretaker)).toBe(299);
    expect(consultationFee(caretaker, 'Home Visit')).toBe(299);
  });

  it('falls back to top-level vendor.pricing when details pricing is absent', () => {
    const doctor: Vendor = {
      id: 'ven-doc-fallback',
      type: 'doctor',
      name: 'Fallback Doctor',
      pricing: {
        onlineConsultationFee: 399,
        homeVisitFee: 750,
        clinicVisitFee: 600,
      },
    };

    expect(visitFee(doctor)).toBe(750);
    expect(consultationFee(doctor, 'Online Consultation')).toBe(399);
    expect(consultationFee(doctor, 'Clinic Visit')).toBe(600);
  });
});
