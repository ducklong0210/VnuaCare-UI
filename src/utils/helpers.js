//
// Bộ hàm tiện ích dùng chung trên toàn hệ thống: định dạng ngày tháng, đánh giá chỉ số y tế và chuẩn hóa nhãn
// Dùng chung cho cả phân hệ Quản trị (Admin) và Cổng Cán bộ (Staff Portal)
//

// Định dạng chuỗi ngày  true là kèm tgian chi tiết
export function formatDate(dateStr, includeTime = false) {
  if (!dateStr || dateStr.startsWith('0001-01-01')) {
    return '—';
  }

  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) {
      return '—';
    }

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    if (includeTime) {
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      return `${day}/${month}/${year} ${hours}:${minutes}`;
    }

    return `${day}/${month}/${year}`;
  } catch {
    return '—';
  }
}

// Chuyển chuỗi ngày từ API sang YYYY-MM-DD (để đổ vào ô <input type="date">)
export function toDateInputValue(dateStr) {
  if (!dateStr || dateStr.startsWith('0001-01-01')) {
    return '';
  }

  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) {
      return '';
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  } catch {
    return '';
  }
}

// Đánh giá thể trạng theo chỉ số BMI (tiêu chuẩn WHO cho người châu Á)
export function evaluateBmi(bmiValue) {
  if (bmiValue === null || bmiValue === undefined || bmiValue === '' || isNaN(Number(bmiValue))) {
    return null;
  }

  const bmi = Number(bmiValue);
  if (bmi < 18.5) {
    return { text: 'Nhẹ cân / Thể lực gầy', tone: 'warning', tagClass: 'badge-warning' };
  }
  if (bmi < 23.0) {
    return { text: 'Bình thường / Cân đối', tone: 'success', tagClass: 'badge-success' };
  }
  if (bmi < 25.0) {
    return { text: 'Thừa cân / Tiền béo phì', tone: 'warning', tagClass: 'badge-warning' };
  }
  return { text: 'Béo phì / Cần theo dõi', tone: 'danger', tagClass: 'badge-danger' };
}

// Đánh giá phân loại mức huyết áp theo chuẩn Bộ Y tế (tâm thu / tâm trương, mmHg)
export function evaluateBloodPressure(systolic, diastolic) {
  const sys = Number(systolic) || 0;
  const dia = Number(diastolic) || 0;
  // Chỉ đánh giá khi đã nhập đủ cả huyết áp tâm thu và tâm trương (> 0)
  if (sys <= 0 || dia <= 0) {
    return null;
  }

  // Tăng huyết áp tâm thu đơn độc: HATT >= 140 và HATTr < 90 (phân độ 1, 2, 3 theo mức HATT chuẩn Bộ Y tế)
  if (sys >= 140 && dia < 90) {
    if (sys >= 180) {
      return { text: 'Tăng huyết áp tâm thu đơn độc (Độ 3)', tone: 'danger', tagClass: 'badge-danger' };
    }
    if (sys >= 160) {
      return { text: 'Tăng huyết áp tâm thu đơn độc (Độ 2)', tone: 'danger', tagClass: 'badge-danger' };
    }
    return { text: 'Tăng huyết áp tâm thu đơn độc (Độ 1)', tone: 'danger', tagClass: 'badge-danger' };
  }

  // Tăng huyết áp độ 3: HATT >= 180 hoặc HATTr >= 110
  if (sys >= 180 || dia >= 110) {
    return { text: 'Tăng huyết áp độ 3', tone: 'danger', tagClass: 'badge-danger' };
  }

  // Tăng huyết áp độ 2: HATT 160 - 179 hoặc HATTr 100 - 109
  if (sys >= 160 || dia >= 100) {
    return { text: 'Tăng huyết áp độ 2', tone: 'danger', tagClass: 'badge-danger' };
  }
  // Tăng huyết áp độ 1: HATT 140 - 159 hoặc HATTr 90 - 99
  if (sys >= 140 || dia >= 90) {
    return { text: 'Tăng huyết áp độ 1', tone: 'danger', tagClass: 'badge-danger' };
  }
  // Bình thường cao (Tiền tăng huyết áp): HATT 130 - 139 hoặc HATTr 85 - 89
  if (sys >= 130 || dia >= 85) {
    return { text: 'Bình thường cao (Tiền tăng huyết áp)', tone: 'warning', tagClass: 'badge-warning' };
  }
  // Hạ huyết áp (kiểm tra trước ngưỡng bình thường để không bỏ sót trường hợp tụt tâm trương đơn độc như 125/55)
  if (sys < 90 || dia < 60) {
    return { text: 'Huyết áp thấp', tone: 'warning', tagClass: 'badge-warning' };
  }
  // Bình thường: HATT 120 - 129 hoặc HATTr 80 - 84
  if (sys >= 120 || dia >= 80) {
    return { text: 'Huyết áp bình thường', tone: 'success', tagClass: 'badge-success' };
  }
  // Tối ưu: HATT < 120 và HATTr < 80
  return { text: 'Huyết áp tối ưu', tone: 'success', tagClass: 'badge-success' };
}

// Xác định cấp xếp loại sức khỏe theo chuẩn Bộ Y tế (Loại I -> Loại V, tránh Loại II nhận nhầm Loại III)
export function getClassificationMeta(classification) {
  const clean = (classification || '').trim();
  if (!clean) {
    return { label: 'Chưa xếp loại', tone: 'muted' };
  }

  if (/^Loại I(?:\s|\(|$)/.test(clean)) return { label: clean, tone: 'grade-1' };
  if (/^Loại II(?:\s|\(|$)/.test(clean)) return { label: clean, tone: 'grade-2' };
  if (/^Loại III(?:\s|\(|$)/.test(clean)) return { label: clean, tone: 'grade-3' };
  if (/^Loại IV(?:\s|\(|$)/.test(clean)) return { label: clean, tone: 'grade-4' };
  if (/^Loại V(?:\s|\(|$)/.test(clean)) return { label: clean, tone: 'grade-5' };

  return { label: clean, tone: 'muted' };
}

// Chuẩn hóa mã giới tính lưu DB ('NAM' | 'NU' | 'KHAC'), tương thích dữ liệu cũ có dấu hoặc tiếng Anh
export function normalizeGenderCode(gender) {
  const clean = (gender || '').trim().toUpperCase();
  if (clean === 'NU' || clean === 'NỮ' || clean === 'FEMALE') {
    return 'NU';
  }
  if (clean === 'KHAC' || clean === 'KHÁC' || clean === 'OTHER') {
    return 'KHAC';
  }
  return 'NAM';
}

// Quy đổi mã giới tính từ DB ('NAM' / 'NU' / 'KHAC') sang nhãn tiếng Việt để hiển thị
export function formatGenderLabel(gender) {
  const clean = (gender || '').trim().toUpperCase();
  if (clean === 'NAM' || clean === 'MALE') return 'Nam';
  if (clean === 'NU' || clean === 'NỮ' || clean === 'FEMALE') return 'Nữ';
  if (clean === 'KHAC' || clean === 'KHÁC' || clean === 'OTHER') return 'Khác';
  return gender || '—';
}

// Chuẩn hóa nhãn tiếng Việt và mã màu hiển thị trạng thái hồ sơ khám
export function getStatusMeta(status) {
  const code = (status || '').toUpperCase();
  if (code === 'COMPLETED') {
    return { label: 'Đã hoàn thành', tone: 'completed' };
  }
  if (code === 'IN_PROGRESS') {
    return { label: 'Đang khám', tone: 'in_progress' };
  }
  if (code === 'CANCELLED') {
    return { label: 'Đã hủy', tone: 'cancelled' };
  }
  return { label: 'Chờ khám', tone: 'pending' };
}
