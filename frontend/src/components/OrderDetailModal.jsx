import React, { useEffect, useRef, useState } from 'react';
import {
  GARMENT_CATEGORIES,
  GARMENT_CATEGORY_OPTIONS,
  KEMIS_MEASUREMENTS,
  MEASUREMENT_CM_OPTIONS,
  MEN_SHIRT_MEASUREMENTS,
  MEN_TROUSER_MEASUREMENTS,
  ORDER_STATUSES,
  STATUS_STYLES,
} from '../utils/constants.js';
import { resolveAssetUrl, updateOrder } from '../utils/api.js';
import { formatCurrencyETB, formatDateISO } from '../utils/formatters.js';
import {
  validateCustomerName,
  validateEthiopianPhone,
  validateNonNegativeDecimal,
} from '../utils/validation.js';
import EthiopianDatePicker from './EthiopianDatePicker.jsx';
import {
  CameraIcon,
  CheckCircleIcon,
  CloseIcon,
  PhoneIcon,
  RulerIcon,
} from './Icons.jsx';

export default function OrderDetailModal({
  order,
  onClose,
  onOrderUpdated,
  onStatusUpdated,
  initialDeliveredPrompt = false,
}) {
  const modalScrollRef = useRef(null);
  const advanceInputRef = useRef(null);
  const prevOrderIdRef = useRef(null);
  const autoCloseTimerRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [currentOrder, setCurrentOrder] = useState(order);
  const [isEditing, setIsEditing] = useState(false);

  const [draftFullName, setDraftFullName] = useState('');
  const [draftPhone, setDraftPhone] = useState('');
  const [draftGender, setDraftGender] = useState('ሴት');

  const [draftStatus, setDraftStatus] = useState('አልተጀመረም');
  const [draftClothType, setDraftClothType] = useState(GARMENT_CATEGORIES.KEMIS);
  const [draftDueDate, setDraftDueDate] = useState('');
  const [draftMeasurements, setDraftMeasurements] = useState({});
  const [draftNotes, setDraftNotes] = useState('');
  const [draftTotalPrice, setDraftTotalPrice] = useState('');
  const [draftAdvancePaid, setDraftAdvancePaid] = useState('');
  const [draftMaterialCost, setDraftMaterialCost] = useState('');

  const [draftPhotoFile, setDraftPhotoFile] = useState(null);
  const [draftPhotoPreview, setDraftPhotoPreview] = useState('');

  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showSuccessOverlay, setShowSuccessOverlay] = useState(false);

  const clearPreviewUrl = (previewUrl) => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
  };

  const syncFromOrder = (sourceOrder) => {
    setDraftFullName(sourceOrder.full_name || '');
    setDraftPhone(sourceOrder.phone || '');
    setDraftGender(sourceOrder.gender === 'ወንድ' ? 'ወንድ' : 'ሴት');
    setDraftStatus(sourceOrder.status || 'አልተጀመረም');
    setDraftClothType(sourceOrder.cloth_type || GARMENT_CATEGORIES.KEMIS);
    setDraftDueDate(
      sourceOrder.due_date ? String(sourceOrder.due_date).slice(0, 10) : ''
    );
    setDraftMeasurements(sourceOrder.measurements || {});
    setDraftNotes(sourceOrder.notes || '');
    setDraftTotalPrice(
      sourceOrder.total_price !== undefined ? String(sourceOrder.total_price) : ''
    );
    setDraftAdvancePaid(
      sourceOrder.advance_paid !== undefined
        ? String(sourceOrder.advance_paid)
        : ''
    );
    setDraftMaterialCost(
      sourceOrder.material_cost !== undefined
        ? String(sourceOrder.material_cost)
        : ''
    );
    setDraftPhotoFile(null);
    setDraftPhotoPreview((prev) => {
      clearPreviewUrl(prev);
      return '';
    });
    setFieldErrors({});
  };

  const focusAdvancePaymentInput = () => {
    setTimeout(() => {
      if (advanceInputRef.current) {
        advanceInputRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
        advanceInputRef.current.focus();
      }
    }, 80);
  };

  useEffect(() => {
    if (!order) {
      prevOrderIdRef.current = null;
      setCurrentOrder(null);
      setShowSuccessOverlay(false);
      if (autoCloseTimerRef.current) {
        clearTimeout(autoCloseTimerRef.current);
        autoCloseTimerRef.current = null;
      }
      return;
    }
    setCurrentOrder(order);
    syncFromOrder(order);
    if (prevOrderIdRef.current !== order.id) {
      prevOrderIdRef.current = order.id;
      setErrorMsg('');
      setShowSuccessOverlay(false);
      if (autoCloseTimerRef.current) {
        clearTimeout(autoCloseTimerRef.current);
        autoCloseTimerRef.current = null;
      }
      if (
        initialDeliveredPrompt &&
        Number(order.advance_paid || 0) < Number(order.total_price || 0)
      ) {
        setDraftStatus('ተረክቧል');
        setIsEditing(true);
        focusAdvancePaymentInput();
      } else {
        setIsEditing(false);
      }
    }
  }, [order, initialDeliveredPrompt]);

  useEffect(() => {
    return () => {
      if (autoCloseTimerRef.current) {
        clearTimeout(autoCloseTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      clearPreviewUrl(draftPhotoPreview);
    };
  }, [draftPhotoPreview]);

  const activeOrder = currentOrder || order;
  if (!activeOrder) return null;

  const notifyOrderUpdated = onOrderUpdated || onStatusUpdated;
  const activeClothType = isEditing ? draftClothType : activeOrder.cloth_type;
  const isMenSuit = activeClothType === GARMENT_CATEGORIES.MEN_SUIT;
  const measurements = activeOrder.measurements || {};
  const statusStyle =
    STATUS_STYLES[draftStatus] || STATUS_STYLES['አልተጀመረም'];

  const hasUnsavedStatusChange = draftStatus !== activeOrder.status;
  const showSaveBar = isEditing || hasUnsavedStatusChange;
  const needsDeliveredPayment =
    draftStatus === 'ተረክቧል' &&
    Number(draftAdvancePaid || 0) < Number(draftTotalPrice || 0);
  const isPaidInFull =
    Number(activeOrder.total_price) > 0 &&
    Number(activeOrder.advance_paid) >= Number(activeOrder.total_price);

  const handleStatusSelectChange = (e) => {
    const nextStatus = e.target.value;
    setErrorMsg('');
    setDraftStatus(nextStatus);

    if (
      nextStatus === 'ተረክቧል' &&
      Number(draftAdvancePaid || 0) < Number(draftTotalPrice || 0)
    ) {
      if (!isEditing) {
        setIsEditing(true);
      }
      focusAdvancePaymentInput();
    }
  };

  const handleFillFullPayment = () => {
    setDraftAdvancePaid(String(draftTotalPrice || 0));
    setFieldErrors((prev) => ({ ...prev, advancePaid: '' }));
    setErrorMsg('');
  };

  const handleNameChange = (e) => {
    const val = e.target.value;
    setDraftFullName(val);
    setFieldErrors((prev) => ({
      ...prev,
      fullName: val.trim() === '' ? 'እባክዎ የደንበኛውን ሙሉ ስም ያስገቡ።' : validateCustomerName(val),
    }));
  };

  const handlePhoneChange = (e) => {
    const raw = e.target.value;
    const digitsOnly = raw.replace(/\D/g, '').slice(0, 10);
    setDraftPhone(digitsOnly);

    if (/\D/.test(raw)) {
      setFieldErrors((prev) => ({
        ...prev,
        phone: 'እባክዎ ትክክለኛ የስልክ ቁጥር (10 አሃዝ ቁጥር ብቻ) ያስገቡ።',
      }));
      return;
    }

    setFieldErrors((prev) => ({
      ...prev,
      phone: digitsOnly.length === 10 ? validateEthiopianPhone(digitsOnly) : '',
    }));
  };

  const handleDecimalChange =
    (field, label, setter, { required = false } = {}) =>
    (e) => {
      const raw = e.target.value;
      if (raw !== '' && !/^\d*\.?\d{0,2}$/.test(raw)) {
        setFieldErrors((prev) => ({
          ...prev,
          [field]: `${label} አዎንታዊ ቁጥር ብቻ መሆን አለበት።`,
        }));
        return;
      }

      setter(raw);
      const err = validateNonNegativeDecimal(raw, { required, label });
      setFieldErrors((prev) => {
        const next = { ...prev, [field]: err };
        const nextTotal = Number(
          field === 'totalPrice' ? raw || 0 : draftTotalPrice || 0
        );
        const nextAdv = Number(
          field === 'advancePaid' ? raw || 0 : draftAdvancePaid || 0
        );
        if (
          (field === 'totalPrice' || field === 'advancePaid') &&
          !Number.isNaN(nextTotal) &&
          !Number.isNaN(nextAdv) &&
          nextAdv > nextTotal
        ) {
          next.advancePaid = 'ቀብድ ከጠቅላላ ዋጋ ሊበልጥ አይችልም።';
        } else if (
          field === 'totalPrice' &&
          !validateNonNegativeDecimal(draftAdvancePaid, {
            label: 'የተከፈለ ቀብድ',
          })
        ) {
          next.advancePaid = '';
        }
        return next;
      });
    };

  const handleMeasurementSelect = (key, val) => {
    setDraftMeasurements((prev) => ({
      ...prev,
      [key]: val,
    }));
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    clearPreviewUrl(draftPhotoPreview);
    setDraftPhotoFile(file);
    setDraftPhotoPreview(URL.createObjectURL(file));
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    syncFromOrder(activeOrder);
    setErrorMsg('');
  };

  const scrollToTop = () => {
    modalScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveChanges = async () => {
    setErrorMsg('');
    setShowSuccessOverlay(false);

    const totalNum = Number(draftTotalPrice || 0);
    const advNum = Number(draftAdvancePaid || 0);

    const errors = {
      fullName: validateCustomerName(draftFullName),
      phone: validateEthiopianPhone(draftPhone),
      dueDate: draftDueDate
        ? ''
        : 'እባክዎ የሚረከብበትን ቀን በኢትዮጵያ አቆጣጠር ይምረጡ።',
      totalPrice: validateNonNegativeDecimal(draftTotalPrice, {
        required: true,
        label: 'ጠቅላላ ዋጋ',
      }),
      advancePaid: validateNonNegativeDecimal(draftAdvancePaid, {
        required: false,
        label: 'የተከፈለ ቀብድ',
      }),
      materialCost: validateNonNegativeDecimal(draftMaterialCost, {
        required: false,
        label: 'የጥሬ ዕቃ ወጪ',
      }),
    };

    if (!errors.totalPrice && !errors.advancePaid && advNum > totalNum) {
      errors.advancePaid = 'ቀብድ ከጠቅላላ ዋጋ ሊበልጥ አይችልም።';
    }

    if (
      !errors.totalPrice &&
      !errors.advancePaid &&
      draftStatus === 'ተረክቧል' &&
      advNum < totalNum
    ) {
      errors.advancePaid =
        "ትዕዛዙ 'ተረክቧል' ከመባሉ በፊት ሙሉ ክፍያው መጠናቀቅ አለበት።";
    }

    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) {
      if (errors.advancePaid && draftStatus === 'ተረክቧል' && advNum < totalNum) {
        setIsEditing(true);
        setErrorMsg("ትዕዛዙ 'ተረክቧል' ከመባሉ በፊት ሙሉ ክፍያው መጠናቀቅ አለበት።");
        focusAdvancePaymentInput();
      } else {
        setErrorMsg('እባክዎ በቀይ የተመለከቱትን መስኮች በትክክል ይሙሉ።');
        scrollToTop();
      }
      return;
    }

    const cleanedMeasurements = Object.fromEntries(
      Object.entries(draftMeasurements).filter(
        ([, val]) => String(val).trim() !== ''
      )
    );

    const formData = new FormData();
    formData.append('full_name', draftFullName.trim());
    formData.append('phone', draftPhone.trim());
    formData.append('gender', draftGender);
    formData.append('cloth_type', draftClothType);
    formData.append('measurements', JSON.stringify(cleanedMeasurements));
    formData.append('notes', draftNotes.trim());
    formData.append('due_date', draftDueDate);
    formData.append('status', draftStatus);
    formData.append('total_price', String(totalNum));
    formData.append('advance_paid', String(advNum));
    formData.append('material_cost', String(Number(draftMaterialCost || 0)));
    if (draftPhotoFile) {
      formData.append('design_photo', draftPhotoFile);
    }

    try {
      setSaving(true);
      const res = await updateOrder(activeOrder.id, formData);
      const updatedOrder = res?.order;

      setIsEditing(false);
      setDraftPhotoFile(null);
      setDraftPhotoPreview((prev) => {
        clearPreviewUrl(prev);
        return '';
      });

      if (updatedOrder) {
        setCurrentOrder(updatedOrder);
        syncFromOrder(updatedOrder);
        if (notifyOrderUpdated) {
          notifyOrderUpdated(updatedOrder);
        }
      }

      setShowSuccessOverlay(true);

      if (autoCloseTimerRef.current) {
        clearTimeout(autoCloseTimerRef.current);
      }
      autoCloseTimerRef.current = setTimeout(() => {
        autoCloseTimerRef.current = null;
        setShowSuccessOverlay(false);
        if (onCloseRef.current) {
          onCloseRef.current();
        }
      }, 2000);
    } catch (err) {
      setErrorMsg(err.message || 'ለውጦቹን ማስቀመጥ አልተቻለም።');
      scrollToTop();
    } finally {
      setSaving(false);
    }
  };

  const renderEditMeasurementSelect = (field) => {
    const currentVal = draftMeasurements[field.key]
      ? String(draftMeasurements[field.key])
      : '';
    const hasCustomVal =
      currentVal !== '' &&
      !MEASUREMENT_CM_OPTIONS.includes(Number(currentVal));

    return (
      <div key={field.key} className="min-w-0">
        <label className="block text-[11px] font-semibold text-[#44403C] mb-1 truncate">
          {field.label}
        </label>
        <select
          value={currentVal}
          onChange={(e) => handleMeasurementSelect(field.key, e.target.value)}
          className="w-full bg-white border border-[#EAE2D6] focus:border-[#D95B16] rounded-xl px-2.5 py-2 text-xs sm:text-sm text-[#1C1917] outline-none"
        >
          <option value="">ልኬት ይምረጡ...</option>
          {hasCustomVal && (
            <option value={currentVal}>{currentVal} ሴ.ሜ</option>
          )}
          {MEASUREMENT_CM_OPTIONS.map((cm) => (
            <option key={cm} value={String(cm)}>
              {cm} ሴ.ሜ
            </option>
          ))}
        </select>
      </div>
    );
  };

  const liveRemaining = Math.max(
    0,
    Number(draftTotalPrice || 0) - Number(draftAdvancePaid || 0)
  );

  const displayedPhotoUrl =
    draftPhotoPreview || resolveAssetUrl(activeOrder.design_photo_url);

  return (
    <div className="fixed inset-0 z-50 bg-[#1C1917]/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        ref={modalScrollRef}
        className="bg-white w-full sm:max-w-2xl mx-auto max-h-[92vh] overflow-y-auto overflow-x-hidden rounded-t-3xl sm:rounded-3xl border border-[#EAE2D6] shadow-xl flex flex-col"
      >
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-[#EAE2D6] px-4 sm:px-5 py-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#78716C]">
              የትዕዛዝ ዝርዝር #{activeOrder.id}
            </p>
            <h3 className="text-base sm:text-lg font-extrabold text-[#1C1917] truncate">
              {isEditing
                ? draftFullName || activeOrder.full_name
                : activeOrder.full_name}
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isEditing ? (
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setIsEditing(true);
                }}
                className="bg-[#FAF6F0] hover:bg-[#EAE2D6] text-[#1C1917] border border-[#EAE2D6] text-xs font-bold px-3.5 sm:px-4 py-2 rounded-full transition-colors"
              >
                አስተካክል
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={saving}
                className="px-4 py-1.5 rounded-full bg-stone-200 hover:bg-stone-300 disabled:opacity-60 text-stone-900 font-semibold text-sm border border-stone-300 transition"
              >
                ሰርዝ
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="ሳታስቀምጥ ዝጋ"
              className="w-9 h-9 rounded-full bg-[#FAF6F0] hover:bg-[#EAE2D6] text-[#1C1917] flex items-center justify-center transition-colors"
            >
              <CloseIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-5">
          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-red-800 rounded-2xl px-4 py-3 text-sm font-medium">
              {errorMsg}
            </div>
          )}

          {isEditing ? (
            <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-2xl p-4 space-y-4">
              <h4 className="text-xs font-bold text-[#D95B16]">
                የደንበኛ እና የልብስ መረጃ ማስተካከያ
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#44403C] mb-1">
                    ሙሉ ስም *
                  </label>
                  <input
                    type="text"
                    value={draftFullName}
                    onChange={handleNameChange}
                    onBlur={() =>
                      setFieldErrors((prev) => ({
                        ...prev,
                        fullName: validateCustomerName(draftFullName),
                      }))
                    }
                    className={`w-full bg-white border rounded-xl px-3 py-2.5 text-sm text-[#1C1917] outline-none ${
                      fieldErrors.fullName
                        ? 'border-red-500'
                        : 'border-[#EAE2D6] focus:border-[#D95B16]'
                    }`}
                  />
                  {fieldErrors.fullName && (
                    <p className="text-[11px] text-red-600 mt-1">
                      {fieldErrors.fullName}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#44403C] mb-1">
                    ስልክ ቁጥር *
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={draftPhone}
                    onChange={handlePhoneChange}
                    onBlur={() =>
                      setFieldErrors((prev) => ({
                        ...prev,
                        phone: validateEthiopianPhone(draftPhone),
                      }))
                    }
                    className={`w-full bg-white border rounded-xl px-3 py-2.5 text-sm text-[#1C1917] outline-none ${
                      fieldErrors.phone
                        ? 'border-red-500'
                        : 'border-[#EAE2D6] focus:border-[#D95B16]'
                    }`}
                  />
                  {fieldErrors.phone && (
                    <p className="text-[11px] text-red-600 mt-1">
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <div>
                  <label className="block text-[11px] font-bold text-[#44403C] mb-1">
                    ጾታ *
                  </label>
                  <div className="inline-flex bg-white border border-[#EAE2D6] rounded-full p-1 gap-1">
                    {['ሴት', 'ወንድ'].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setDraftGender(g)}
                        className={`px-5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                          draftGender === g
                            ? 'bg-[#1C1917] text-white'
                            : 'text-[#57534E] hover:text-[#1C1917]'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#44403C] mb-1">
                    የልብስ አይነት
                  </label>
                  <select
                    value={draftClothType}
                    onChange={(e) => setDraftClothType(e.target.value)}
                    className="w-full bg-white border border-[#EAE2D6] focus:border-[#D95B16] rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold text-[#1C1917] outline-none"
                  >
                    {GARMENT_CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="text-sm font-bold text-[#1C1917]">
                  {activeOrder.cloth_type}
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#57534E]">
                  <span className="inline-flex items-center gap-1">
                    <PhoneIcon className="w-3.5 h-3.5" />
                    {activeOrder.phone}
                  </span>
                  <span>ጾታ: {activeOrder.gender}</span>
                  <span>መረከቢያ ቀን: {formatDateISO(activeOrder.due_date)}</span>
                </div>
              </div>

              <span
                className={`text-base sm:text-lg font-bold px-4 py-1.5 rounded-full shadow-sm ${statusStyle.badge}`}
              >
                {draftStatus}
              </span>
            </div>
          )}

          {isEditing && (
            <div className="bg-white border border-[#EAE2D6] rounded-2xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="order-status-select"
                  className="text-xs font-bold text-[#78716C]"
                >
                  የትዕዛዝ ሁኔታ
                </label>
                {hasUnsavedStatusChange && (
                  <span className="text-[11px] font-bold text-[#D95B16]">
                    ያልተቀመጠ ለውጥ አለ — "ለውጦችን አስቀምጥ" ይጫኑ
                  </span>
                )}
              </div>

              <select
                id="order-status-select"
                value={draftStatus}
                disabled={saving}
                onChange={handleStatusSelectChange}
                className="w-full bg-[#FAF6F0] border border-[#EAE2D6] focus:border-[#D95B16] rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#1C1917] outline-none"
              >
                {ORDER_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          )}

          {isEditing && (
            <div className="bg-white border border-[#EAE2D6] rounded-2xl p-4 space-y-2">
              <label className="block text-xs font-bold text-[#44403C]">
                የሚረከብበት ቀን (በኢትዮጵያ አቆጣጠር)
              </label>
              <EthiopianDatePicker
                value={draftDueDate}
                hasError={Boolean(fieldErrors.dueDate)}
                onChange={(iso) => {
                  setDraftDueDate(iso);
                  setFieldErrors((prev) => ({
                    ...prev,
                    dueDate: iso
                      ? ''
                      : 'እባክዎ የሚረከብበትን ቀን በኢትዮጵያ አቆጣጠር ይምረጡ።',
                  }));
                }}
              />
              {fieldErrors.dueDate && (
                <p className="text-xs font-medium text-red-600">
                  {fieldErrors.dueDate}
                </p>
              )}
            </div>
          )}

          {(displayedPhotoUrl || isEditing) && (
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-[#1C1917]">
                የጥለት / ዲዛይን ፎቶ
              </h4>

              {displayedPhotoUrl && (
                <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-2xl p-2">
                  <img
                    src={displayedPhotoUrl}
                    alt="የጥለት ዲዛይን"
                    className="w-full max-h-64 object-contain rounded-xl bg-white"
                  />
                </div>
              )}

              {isEditing && (
                <label className="flex items-center justify-center gap-2 border-2 border-dashed border-[#D95B16]/50 hover:border-[#D95B16] bg-[#FAF6F0] rounded-2xl px-4 py-3 cursor-pointer transition-colors text-xs sm:text-sm font-semibold text-[#1C1917]">
                  <CameraIcon className="w-5 h-5 text-[#D95B16] shrink-0" />
                  <span className="truncate">
                    {draftPhotoFile
                      ? `አዲስ ፎቶ: ${draftPhotoFile.name}`
                      : displayedPhotoUrl
                      ? 'የጥለት ፎቶ ቀይር (አዲስ ፎቶ ይምረጡ)'
                      : 'የጥለት ፎቶ ጨምር'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          )}

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <RulerIcon className="w-4 h-4 text-[#D95B16]" />
              <h4 className="text-sm font-bold text-[#1C1917]">
                የተመዘገቡ ልኬቶች (በሴ.ሜ)
              </h4>
            </div>

            {!isMenSuit ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {isEditing
                  ? KEMIS_MEASUREMENTS.map(renderEditMeasurementSelect)
                  : KEMIS_MEASUREMENTS.map((field) => (
                      <div
                        key={field.key}
                        className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-xl px-3 py-2"
                      >
                        <p className="text-[11px] text-[#78716C]">
                          {field.label}
                        </p>
                        <p className="text-sm font-bold text-[#1C1917]">
                          {measurements[field.key]
                            ? `${measurements[field.key]} ሴ.ሜ`
                            : '—'}
                        </p>
                      </div>
                    ))}
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <p className="text-xs font-bold text-[#D95B16] mb-1.5">
                    ለሸሚዝ
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {isEditing
                      ? MEN_SHIRT_MEASUREMENTS.map(renderEditMeasurementSelect)
                      : MEN_SHIRT_MEASUREMENTS.map((field) => (
                          <div
                            key={field.key}
                            className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-xl px-3 py-2"
                          >
                            <p className="text-[11px] text-[#78716C]">
                              {field.label}
                            </p>
                            <p className="text-sm font-bold text-[#1C1917]">
                              {measurements[field.key]
                                ? `${measurements[field.key]} ሴ.ሜ`
                                : '—'}
                            </p>
                          </div>
                        ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-bold text-[#1C1917] mb-1.5">
                    ለሱሪ
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {isEditing
                      ? MEN_TROUSER_MEASUREMENTS.map(renderEditMeasurementSelect)
                      : MEN_TROUSER_MEASUREMENTS.map((field) => (
                          <div
                            key={field.key}
                            className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-xl px-3 py-2"
                          >
                            <p className="text-[11px] text-[#78716C]">
                              {field.label}
                            </p>
                            <p className="text-sm font-bold text-[#1C1917]">
                              {measurements[field.key]
                                ? `${measurements[field.key]} ሴ.ሜ`
                                : '—'}
                            </p>
                          </div>
                        ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {isEditing ? (
            <div>
              <label className="block text-xs font-bold text-[#44403C] mb-1.5">
                ተጨማሪ ማስታወሻ
              </label>
              <textarea
                rows={3}
                value={draftNotes}
                onChange={(e) => setDraftNotes(e.target.value)}
                placeholder="ተጨማሪ ማስታወሻ..."
                className="w-full bg-[#FAF6F0] border border-[#EAE2D6] focus:border-[#D95B16] rounded-2xl px-4 py-3 text-sm text-[#1C1917] outline-none resize-none"
              />
            </div>
          ) : (
            activeOrder.notes && (
              <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-2xl p-4">
                <p className="text-xs font-bold text-[#78716C] mb-1">
                  ተጨማሪ ማስታወሻ
                </p>
                <p className="text-sm text-[#1C1917] whitespace-pre-line">
                  {activeOrder.notes}
                </p>
              </div>
            )
          )}

          {isEditing ? (
            <div className="space-y-3">
              {needsDeliveredPayment && (
                <div className="bg-amber-50 border border-[#D95B16]/50 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                  <p className="text-xs sm:text-sm font-bold text-[#B45309]">
                    ደንበኛው ልብሱን ስለተረከበ ሙሉ ክፍያውን (ቀሪውን ሂሳብ) እዚህ ያስተካክሉ።
                  </p>
                  <button
                    type="button"
                    onClick={handleFillFullPayment}
                    className="bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold px-4 py-2 rounded-full whitespace-nowrap shrink-0 shadow-sm transition-colors"
                  >
                    ሙሉውን ከፍሏል (ቀሪውን ሙላ)
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#44403C] mb-1">
                    ጠቅላላ ዋጋ (ብር) *
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={draftTotalPrice}
                    onChange={handleDecimalChange(
                      'totalPrice',
                      'ጠቅላላ ዋጋ',
                      setDraftTotalPrice,
                      { required: true }
                    )}
                    className={`w-full bg-[#FAF6F0] border rounded-xl px-3 py-2 text-sm text-[#1C1917] outline-none ${
                      fieldErrors.totalPrice
                        ? 'border-red-500'
                        : 'border-[#EAE2D6] focus:border-[#D95B16]'
                    }`}
                  />
                  {fieldErrors.totalPrice && (
                    <p className="text-[11px] text-red-600 mt-1">
                      {fieldErrors.totalPrice}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#44403C] mb-1">
                    የተከፈለ ቀብድ / ክፍያ (ብር)
                  </label>
                  <input
                    ref={advanceInputRef}
                    type="text"
                    inputMode="decimal"
                    value={draftAdvancePaid}
                    onChange={handleDecimalChange(
                      'advancePaid',
                      'የተከፈለ ቀብድ',
                      setDraftAdvancePaid
                    )}
                    className={`w-full border rounded-xl px-3 py-2 text-sm text-[#1C1917] outline-none transition-all ${
                      fieldErrors.advancePaid
                        ? 'bg-[#FAF6F0] border-red-500 ring-2 ring-red-200'
                        : needsDeliveredPayment
                        ? 'bg-amber-50/60 border-[#D95B16] ring-2 ring-[#D95B16]/30'
                        : 'bg-[#FAF6F0] border-[#EAE2D6] focus:border-[#D95B16]'
                    }`}
                  />
                  {fieldErrors.advancePaid && (
                    <p className="text-[11px] text-red-600 mt-1">
                      {fieldErrors.advancePaid}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#44403C] mb-1">
                    የጥሬ ዕቃ ወጪ (ብር)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={draftMaterialCost}
                    onChange={handleDecimalChange(
                      'materialCost',
                      'የጥሬ ዕቃ ወጪ',
                      setDraftMaterialCost
                    )}
                    className={`w-full bg-[#FAF6F0] border rounded-xl px-3 py-2 text-sm text-[#1C1917] outline-none ${
                      fieldErrors.materialCost
                        ? 'border-red-500'
                        : 'border-[#EAE2D6] focus:border-[#D95B16]'
                    }`}
                  />
                  {fieldErrors.materialCost && (
                    <p className="text-[11px] text-red-600 mt-1">
                      {fieldErrors.materialCost}
                    </p>
                  )}
                </div>

                <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-xl px-3 py-2 flex flex-col justify-center">
                  <p className="text-[11px] text-[#78716C]">ቀሪ ክፍያ</p>
                  <p className="text-sm font-extrabold text-[#D95B16]">
                    {formatCurrencyETB(liveRemaining)}
                  </p>
                </div>
              </div>
            </div>
          ) : isPaidInFull ? (
            <div className="space-y-2">
              <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-2xl p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] text-[#78716C]">ጠቅላላ ዋጋ</p>
                  <p className="text-base sm:text-lg font-extrabold text-[#1C1917] mt-0.5">
                    {formatCurrencyETB(activeOrder.total_price)}
                  </p>
                </div>
                <span className="bg-emerald-100 text-emerald-800 font-bold text-sm sm:text-base px-4 py-1.5 rounded-full">
                  ተከፍሏል
                </span>
              </div>
              <p className="text-[11px] text-[#78716C] px-1">
                የጥሬ ዕቃ ወጪ: {formatCurrencyETB(activeOrder.material_cost)}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-2xl p-3">
                <p className="text-[11px] text-[#78716C]">ጠቅላላ ዋጋ</p>
                <p className="text-sm font-extrabold text-[#1C1917] mt-0.5">
                  {formatCurrencyETB(activeOrder.total_price)}
                </p>
              </div>
              <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-2xl p-3">
                <p className="text-[11px] text-[#78716C]">የተከፈለ ቀብድ</p>
                <p className="text-sm font-extrabold text-[#15803D] mt-0.5">
                  {formatCurrencyETB(activeOrder.advance_paid)}
                </p>
              </div>
              <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-2xl p-3">
                <p className="text-[11px] text-[#78716C]">ቀሪ ክፍያ</p>
                <p className="text-sm font-extrabold text-[#D95B16] mt-0.5">
                  {formatCurrencyETB(activeOrder.remaining_balance)}
                </p>
              </div>
              <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-2xl p-3">
                <p className="text-[11px] text-[#78716C]">የጥሬ ዕቃ ወጪ</p>
                <p className="text-sm font-extrabold text-[#1C1917] mt-0.5">
                  {formatCurrencyETB(activeOrder.material_cost)}
                </p>
              </div>
            </div>
          )}

          {showSaveBar && (
            <div className="sticky bottom-0 bg-white/95 backdrop-blur border-t border-[#EAE2D6] pt-3 pb-1">
              <button
                type="button"
                onClick={handleSaveChanges}
                disabled={saving}
                className="w-full px-6 py-3 rounded-full bg-[#1C1917] hover:bg-[#292524] disabled:opacity-60 text-white text-sm font-bold shadow-sm transition-all"
              >
                {saving ? 'በማስቀመጥ ላይ...' : 'ለውጦችን አስቀምጥ'}
              </button>
            </div>
          )}
        </div>
      </div>

      {showSuccessOverlay && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[1px] p-4"
        >
          <div className="w-full max-w-md aspect-square sm:aspect-auto sm:min-h-[260px] rounded-2xl bg-white border-2 border-emerald-400 shadow-2xl p-8 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <CheckCircleIcon className="w-10 h-10" />
            </div>
            <h4 className="text-xl font-bold text-stone-900 mt-4">
              ለውጦቹ በተሳካ ሁኔታ ተቀምጠዋል!
            </h4>
            <p className="text-sm text-stone-500 mt-2">
              የተስተካከለው መረጃ ተመዝግቧል።
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
