import React, { useEffect, useState } from 'react';
import {
  GARMENT_CATEGORIES,
  GARMENT_CATEGORY_OPTIONS,
  KEMIS_MEASUREMENTS,
  MEASUREMENT_CM_OPTIONS,
  MEN_SHIRT_MEASUREMENTS,
  MEN_TROUSER_MEASUREMENTS,
} from '../utils/constants.js';
import { createOrder, lookupCustomerByPhone } from '../utils/api.js';
import { formatCurrencyETB } from '../utils/formatters.js';
import {
  validateCustomerName,
  validateEthiopianPhone,
  validateNonNegativeDecimal,
} from '../utils/validation.js';
import EthiopianDatePicker from './EthiopianDatePicker.jsx';
import {
  CameraIcon,
  CheckCircleIcon,
  RulerIcon,
  CloseIcon,
} from './Icons.jsx';

export default function OrderForm({ onOrderCreated }) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('ሴት');
  const [clothType, setClothType] = useState(GARMENT_CATEGORIES.KEMIS);
  const [measurements, setMeasurements] = useState({});
  const [designPhoto, setDesignPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [notes, setNotes] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [totalPrice, setTotalPrice] = useState('');
  const [advancePaid, setAdvancePaid] = useState('');
  const [materialCost, setMaterialCost] = useState('');

  const [fieldErrors, setFieldErrors] = useState({});
  const [matchedCustomer, setMatchedCustomer] = useState(null);
  const [lookingUpCustomer, setLookingUpCustomer] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    const trimmed = phone.trim();
    if (!/^(09|07)\d{8}$/.test(trimmed)) {
      setMatchedCustomer(null);
      return undefined;
    }

    const timer = setTimeout(async () => {
      try {
        setLookingUpCustomer(true);
        const res = await lookupCustomerByPhone(trimmed);
        if (res?.customer) {
          setMatchedCustomer(res.customer);
          setFullName(res.customer.full_name || '');
          setFieldErrors((prev) => ({ ...prev, fullName: '' }));
          if (res.customer.gender === 'ሴት' || res.customer.gender === 'ወንድ') {
            setGender(res.customer.gender);
          }
        } else {
          setMatchedCustomer(null);
        }
      } catch {
        setMatchedCustomer(null);
      } finally {
        setLookingUpCustomer(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [phone]);

  useEffect(() => {
    return () => {
      if (photoPreview) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  const setSingleFieldError = (field, msg) => {
    setFieldErrors((prev) => ({ ...prev, [field]: msg }));
  };

  const handleNameChange = (e) => {
    const val = e.target.value;
    setFullName(val);
    if (val.trim() === '') {
      setSingleFieldError('fullName', '');
    } else {
      setSingleFieldError('fullName', validateCustomerName(val));
    }
  };

  const handlePhoneChange = (e) => {
    const raw = e.target.value;
    const digitsOnly = raw.replace(/\D/g, '').slice(0, 10);
    setPhone(digitsOnly);

    if (/\D/.test(raw)) {
      setSingleFieldError(
        'phone',
        'እባክዎ ትክክለኛ የስልክ ቁጥር (10 አሃዝ ቁጥር ብቻ) ያስገቡ።'
      );
      return;
    }

    if (digitsOnly.length === 10) {
      setSingleFieldError('phone', validateEthiopianPhone(digitsOnly));
    } else {
      setSingleFieldError('phone', '');
    }
  };

  const handleDecimalChange = (field, label, setter, { required = false } = {}) => (e) => {
    const raw = e.target.value;
    if (raw !== '' && !/^\d*\.?\d{0,2}$/.test(raw)) {
      setSingleFieldError(field, `${label} አዎንታዊ ቁጥር ብቻ መሆን አለበት።`);
      return;
    }

    setter(raw);
    const err = validateNonNegativeDecimal(raw, { required, label });
    setFieldErrors((prev) => {
      const next = { ...prev, [field]: err };
      const nextTotal = Number(field === 'totalPrice' ? raw || 0 : totalPrice || 0);
      const nextAdv = Number(field === 'advancePaid' ? raw || 0 : advancePaid || 0);
      if (
        (field === 'totalPrice' || field === 'advancePaid') &&
        !Number.isNaN(nextTotal) &&
        !Number.isNaN(nextAdv) &&
        nextAdv > nextTotal
      ) {
        next.advancePaid = 'ቀብድ ከጠቅላላ ዋጋ ሊበልጥ አይችልም።';
      } else if (field === 'totalPrice' && !validateNonNegativeDecimal(advancePaid, { label: 'የተከፈለ ቀብድ' })) {
        next.advancePaid = '';
      }
      return next;
    });
  };

  const handleCategoryChange = (option) => {
    setClothType(option.value);
    setMeasurements({});
    if (!matchedCustomer) {
      setGender(option.defaultGender);
    }
  };

  const handleMeasurementChange = (key, value) => {
    setMeasurements((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
    }
    setDesignPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const clearPhoto = () => {
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
    }
    setDesignPhoto(null);
    setPhotoPreview('');
  };

  const numericTotal = Number(totalPrice || 0);
  const numericAdvance = Number(advancePaid || 0);
  const remainingBalance =
    !Number.isNaN(numericTotal) && !Number.isNaN(numericAdvance)
      ? Math.max(0, numericTotal - numericAdvance)
      : 0;

  const resetForm = () => {
    setFullName('');
    setPhone('');
    setGender('ሴት');
    setClothType(GARMENT_CATEGORIES.KEMIS);
    setMeasurements({});
    clearPhoto();
    setNotes('');
    setDueDate('');
    setTotalPrice('');
    setAdvancePaid('');
    setMaterialCost('');
    setFieldErrors({});
    setMatchedCustomer(null);
  };

  const validateAllFields = () => {
    const errors = {
      fullName: validateCustomerName(fullName),
      phone: validateEthiopianPhone(phone),
      dueDate: dueDate ? '' : 'እባክዎ የሚረከብበትን ቀን በኢትዮጵያ አቆጣጠር ይምረጡ።',
      totalPrice: validateNonNegativeDecimal(totalPrice, {
        required: true,
        label: 'ጠቅላላ የስፌት ዋጋ',
      }),
      advancePaid: validateNonNegativeDecimal(advancePaid, {
        required: false,
        label: 'የተከፈለ ቀብድ',
      }),
      materialCost: validateNonNegativeDecimal(materialCost, {
        required: false,
        label: 'የጥሬ ዕቃ ወጪ',
      }),
    };

    if (!errors.totalPrice && !errors.advancePaid && numericAdvance > numericTotal) {
      errors.advancePaid = 'ቀብድ ከጠቅላላ ዋጋ ሊበልጥ አይችልም።';
    }

    setFieldErrors(errors);
    return !Object.values(errors).some(Boolean);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!validateAllFields()) {
      setErrorMsg('እባክዎ በቀይ የተመለከቱትን መስኮች በትክክል ይሙሉ።');
      return;
    }

    const cleanedMeasurements = Object.fromEntries(
      Object.entries(measurements).filter(([, val]) => String(val).trim() !== '')
    );

    const formData = new FormData();
    formData.append('full_name', fullName.trim());
    formData.append('phone', phone.trim());
    formData.append('gender', gender);
    formData.append('cloth_type', clothType);
    formData.append('measurements', JSON.stringify(cleanedMeasurements));
    formData.append('notes', notes.trim());
    formData.append('due_date', dueDate);
    formData.append('status', 'አልተጀመረም');
    formData.append('total_price', String(numericTotal));
    formData.append('advance_paid', String(numericAdvance || 0));
    formData.append('material_cost', String(Number(materialCost || 0)));
    if (designPhoto) {
      formData.append('design_photo', designPhoto);
    }

    try {
      setSubmitting(true);
      const res = await createOrder(formData);
      setSuccessMsg(res?.message || 'ትዕዛዙ በተሳካ ሁኔታ ተመዝግቧል።');
      resetForm();
      if (onOrderCreated) {
        await onOrderCreated(res?.order);
      }
    } catch (err) {
      setErrorMsg(err.message || 'ትዕዛዙን ማስቀመጥ አልተቻለም።');
    } finally {
      setSubmitting(false);
    }
  };

  const isMenSuit = clothType === GARMENT_CATEGORIES.MEN_SUIT;

  const renderMeasurementSelect = (field) => (
    <div key={field.key}>
      <label className="block text-xs font-semibold text-[#44403C] mb-1">
        {field.label}
      </label>
      <select
        value={measurements[field.key] || ''}
        onChange={(e) => handleMeasurementChange(field.key, e.target.value)}
        className="w-full bg-white border border-[#EAE2D6] focus:border-[#D95B16] rounded-xl px-3 py-2.5 text-sm text-[#1C1917] outline-none"
      >
        <option value="">ልኬት ይምረጡ...</option>
        {MEASUREMENT_CM_OPTIONS.map((cm) => (
          <option key={cm} value={String(cm)}>
            {cm} ሴ.ሜ
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6 max-w-4xl mx-auto">
      <div className="bg-white border border-[#EAE2D6] rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#1C1917]">
            አዲስ ትዕዛዝ እና ልኬት መመዝገቢያ
          </h2>
          <p className="text-xs sm:text-sm text-[#78716C] mt-1">
            የደንበኛውን መረጃ፣ ትክክለኛ የልብስ ልኬት፣ የጥለት ፎቶ እና የክፍያ ዝርዝር ይሙሉ።
          </p>
        </div>
        <span className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-[#FAF6F0] border border-[#EAE2D6] text-[#78716C] self-start sm:self-auto">
          መነሻ ሁኔታ: አልተጀመረም
        </span>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-2xl px-4 py-3 text-sm font-medium">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] rounded-2xl px-4 py-3 text-sm font-semibold flex items-center gap-2">
          <CheckCircleIcon className="w-5 h-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <section className="bg-white border border-[#EAE2D6] rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-base font-bold text-[#1C1917]">
            1. የደንበኛ መረጃ
          </h3>
          {lookingUpCustomer && (
            <span className="text-xs text-[#78716C]">ደንበኛ በመፈለግ ላይ...</span>
          )}
          {matchedCustomer && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-[#DCFCE7] text-[#15803D] px-3 py-1 rounded-full">
              <CheckCircleIcon className="w-3.5 h-3.5" />
              ነባር ደንበኛ ተገኝቷል ({matchedCustomer.order_count} ትዕዛዞች)
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#44403C] mb-1.5">
              ስልክ ቁጥር *
            </label>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={phone}
              onChange={handlePhoneChange}
              onBlur={() =>
                setSingleFieldError('phone', validateEthiopianPhone(phone))
              }
              placeholder="0911223344"
              className={`w-full bg-[#FAF6F0] border rounded-xl px-4 py-3 text-sm text-[#1C1917] outline-none transition-all ${
                fieldErrors.phone
                  ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-200'
                  : 'border-[#EAE2D6] focus:border-[#D95B16] focus:ring-2 focus:ring-[#D95B16]/15'
              }`}
            />
            {fieldErrors.phone ? (
              <p className="text-xs font-medium text-red-600 mt-1">
                {fieldErrors.phone}
              </p>
            ) : (
              <p className="text-[11px] text-[#78716C] mt-1">
                በ09 ወይም በ07 የሚጀምር 10 አሃዝ ቁጥር ብቻ።
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#44403C] mb-1.5">
              ሙሉ ስም *
            </label>
            <input
              type="text"
              value={fullName}
              onChange={handleNameChange}
              onBlur={() =>
                setSingleFieldError('fullName', validateCustomerName(fullName))
              }
              placeholder="የደንበኛው ሙሉ ስም"
              className={`w-full bg-[#FAF6F0] border rounded-xl px-4 py-3 text-sm text-[#1C1917] outline-none transition-all ${
                fieldErrors.fullName
                  ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-200'
                  : 'border-[#EAE2D6] focus:border-[#D95B16] focus:ring-2 focus:ring-[#D95B16]/15'
              }`}
            />
            {fieldErrors.fullName && (
              <p className="text-xs font-medium text-red-600 mt-1">
                {fieldErrors.fullName}
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#44403C] mb-2">
            ጾታ *
          </label>
          <div className="inline-flex bg-[#FAF6F0] border border-[#EAE2D6] rounded-full p-1 gap-1">
            {['ሴት', 'ወንድ'].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGender(g)}
                className={`px-6 py-2 rounded-full text-sm font-semibold transition-all ${
                  gender === g
                    ? 'bg-[#1C1917] text-white shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white border border-[#EAE2D6] rounded-3xl p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-2">
          <RulerIcon className="w-5 h-5 text-[#D95B16]" />
          <h3 className="text-base font-bold text-[#1C1917]">
            2. የልብስ አይነት እና ልኬት (20 – 120 ሴ.ሜ)
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {GARMENT_CATEGORY_OPTIONS.map((option) => {
            const active = clothType === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => handleCategoryChange(option)}
                className={`text-left rounded-2xl border p-3.5 transition-all flex items-center gap-3 ${
                  active
                    ? 'border-[#D95B16] bg-[#D95B16]/5 ring-2 ring-[#D95B16]/20'
                    : 'border-[#EAE2D6] bg-[#FAF6F0]/60 hover:bg-[#FAF6F0]'
                }`}
              >
                <img
                  src={option.image}
                  alt={option.shortLabel}
                  className="w-11 h-11 rounded-full object-cover border-2 border-[#D95B16] shrink-0"
                />
                <span className="text-xs sm:text-sm font-bold text-[#1C1917] leading-snug">
                  {option.label}
                </span>
              </button>
            );
          })}
        </div>

        {!isMenSuit ? (
          <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-2xl p-4 space-y-3">
            <h4 className="text-sm font-bold text-[#D95B16]">
              የቀሚስ ልኬቶች (ሴ.ሜ)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {KEMIS_MEASUREMENTS.map(renderMeasurementSelect)}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-2xl p-4 space-y-3">
              <h4 className="text-sm font-bold text-[#D95B16]">
                ለሸሚዝ ልኬቶች (ሴ.ሜ)
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {MEN_SHIRT_MEASUREMENTS.map(renderMeasurementSelect)}
              </div>
            </div>

            <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-2xl p-4 space-y-3">
              <h4 className="text-sm font-bold text-[#1C1917]">
                ለሱሪ ልኬቶች (ሴ.ሜ)
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {MEN_TROUSER_MEASUREMENTS.map(renderMeasurementSelect)}
              </div>
            </div>
          </div>
        )}
      </section>

      <section className="bg-white border border-[#EAE2D6] rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
        <h3 className="text-base font-bold text-[#1C1917]">
          3. የጥለት/ዲዛይን ፎቶ እና ማስታወሻ
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <div>
            <label className="block text-xs font-bold text-[#44403C] mb-2">
              የጥለት/ዲዛይን ፎቶ (በካሜራ ወይም ከስልክ ይምረጡ)
            </label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#D95B16]/50 hover:border-[#D95B16] bg-[#FAF6F0] rounded-2xl p-5 cursor-pointer transition-colors text-center">
              <span className="w-11 h-11 rounded-full bg-[#D95B16]/15 text-[#D95B16] flex items-center justify-center mb-2">
                <CameraIcon className="w-6 h-6" />
              </span>
              <span className="text-sm font-semibold text-[#1C1917]">
                {designPhoto ? designPhoto.name : 'የጥለት ፎቶ ያንሱ ወይም ይምረጡ'}
              </span>
              <span className="text-[11px] text-[#78716C] mt-1">
                JPG, PNG ወይም WEBP (እስከ 8MB)
              </span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </label>

            {photoPreview && (
              <div className="mt-3 relative inline-block">
                <img
                  src={photoPreview}
                  alt="የተመረጠ የጥለት ፎቶ"
                  className="w-36 h-36 object-cover rounded-2xl border border-[#EAE2D6] shadow-sm"
                />
                <button
                  type="button"
                  onClick={clearPhoto}
                  aria-label="ፎቶ አስወግድ"
                  className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-[#1C1917] text-white flex items-center justify-center shadow"
                >
                  <CloseIcon className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#44403C] mb-2">
              ተጨማሪ ማስታወሻ
            </label>
            <textarea
              rows={5}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ምሳሌ: የአንገት ቅርጽ፣ የጥለቱ ቀለም፣ ልዩ የእጅጌ ወይም የወገብ ጥያቄ..."
              className="w-full bg-[#FAF6F0] border border-[#EAE2D6] focus:border-[#D95B16] focus:ring-2 focus:ring-[#D95B16]/15 rounded-2xl px-4 py-3 text-sm text-[#1C1917] outline-none resize-none"
            />
          </div>
        </div>
      </section>

      <section className="bg-white border border-[#EAE2D6] rounded-3xl p-5 sm:p-6 shadow-sm space-y-5">
        <h3 className="text-base font-bold text-[#1C1917]">
          4. ቀጠሮ (በኢትዮጵያ አቆጣጠር) እና የክፍያ መረጃ
        </h3>

        <div>
          <label className="block text-xs font-bold text-[#44403C] mb-1.5">
            የሚረከብበት ቀን *
          </label>
          <EthiopianDatePicker
            value={dueDate}
            hasError={Boolean(fieldErrors.dueDate)}
            onChange={(iso) => {
              setDueDate(iso);
              setSingleFieldError(
                'dueDate',
                iso ? '' : 'እባክዎ የሚረከብበትን ቀን በኢትዮጵያ አቆጣጠር ይምረጡ።'
              );
            }}
          />
          {fieldErrors.dueDate && (
            <p className="text-xs font-medium text-red-600 mt-1">
              {fieldErrors.dueDate}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#44403C] mb-1.5">
              ጠቅላላ የስፌት ዋጋ (ብር) *
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={totalPrice}
              onChange={handleDecimalChange(
                'totalPrice',
                'ጠቅላላ የስፌት ዋጋ',
                setTotalPrice,
                { required: true }
              )}
              placeholder="0"
              className={`w-full bg-[#FAF6F0] border rounded-xl px-3.5 py-3 text-sm text-[#1C1917] outline-none ${
                fieldErrors.totalPrice
                  ? 'border-red-500 focus:border-red-500'
                  : 'border-[#EAE2D6] focus:border-[#D95B16]'
              }`}
            />
            {fieldErrors.totalPrice && (
              <p className="text-xs font-medium text-red-600 mt-1">
                {fieldErrors.totalPrice}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#44403C] mb-1.5">
              የተከፈለ ቀብድ (ብር)
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={advancePaid}
              onChange={handleDecimalChange(
                'advancePaid',
                'የተከፈለ ቀብድ',
                setAdvancePaid
              )}
              placeholder="0"
              className={`w-full bg-[#FAF6F0] border rounded-xl px-3.5 py-3 text-sm text-[#1C1917] outline-none ${
                fieldErrors.advancePaid
                  ? 'border-red-500 focus:border-red-500'
                  : 'border-[#EAE2D6] focus:border-[#D95B16]'
              }`}
            />
            {fieldErrors.advancePaid && (
              <p className="text-xs font-medium text-red-600 mt-1">
                {fieldErrors.advancePaid}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#44403C] mb-1.5">
              የጥሬ ዕቃ ወጪ (ብር)
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={materialCost}
              onChange={handleDecimalChange(
                'materialCost',
                'የጥሬ ዕቃ ወጪ',
                setMaterialCost
              )}
              placeholder="0"
              className={`w-full bg-[#FAF6F0] border rounded-xl px-3.5 py-3 text-sm text-[#1C1917] outline-none ${
                fieldErrors.materialCost
                  ? 'border-red-500 focus:border-red-500'
                  : 'border-[#EAE2D6] focus:border-[#D95B16]'
              }`}
            />
            {fieldErrors.materialCost ? (
              <p className="text-xs font-medium text-red-600 mt-1">
                {fieldErrors.materialCost}
              </p>
            ) : (
              <p className="text-[11px] text-[#78716C] mt-1">
                ለዚህ ልብስ የክር፣ ጥለት እና ገበር ወጪ
              </p>
            )}
          </div>
        </div>

        <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[#78716C]">
              ቀሪ ክፍያ (በርክክብ ቀን የሚከፈል)
            </p>
            <p className="text-xl font-extrabold text-[#D95B16]">
              {formatCurrencyETB(remainingBalance)}
            </p>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="bg-[#1C1917] hover:bg-[#292524] disabled:opacity-60 text-white font-bold text-sm sm:text-base px-7 py-3.5 rounded-full shadow-sm active:scale-[0.99] transition-all"
          >
            {submitting ? 'በመመዝገብ ላይ...' : 'ትዕዛዙን መዝግብ'}
          </button>
        </div>
      </section>
    </form>
  );
}
