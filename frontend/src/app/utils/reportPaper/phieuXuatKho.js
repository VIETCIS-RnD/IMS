export function generatePhieuXuatKhoHTML(dataExport) {
  console.log(dataExport)
  return `
<!DOCTYPE html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <title>Biên bản giao nhận</title>
    <style>
      @page {
        size: A4;
        margin: 8mm 5mm 8mm 5mm;
      }
      body {
        font-family: "Times New Roman", Times, serif;
        font-size: 13pt;
        margin: 0;
        padding: 0;
      }
      .header {
        text-align: center;
        font-weight: bold;
        margin-top: 10px;
      }
      .header-left {
        float: left;
        text-align: left;
        font-size: 12pt;
      }
      .header-right {
        float: right;
        text-align: right;
        font-size: 12pt;
      }
      .clear {
        clear: both;
      }
      table {
        border-collapse: collapse;
        width: 100%;
        margin-top: 10px;
      }
      td,
      th {
        border: 1px solid #000;
        padding: 4px;
        text-align: center;
      }
      .no-border td,
      .no-border th {
        border: none;
      }
      .section-title {
        font-weight: bold;
        margin-top: 12px;
        margin-bottom: 5px;
      }
      .left-text {
        text-align: left;
        line-height: 1.5;
      }
    </style>
  </head>
  <body>
    <div class="header-left">
      <div>CN CÔNG TY CP TMDK ĐỒNG THÁP</div>
      <div>TỔNG KHO XĂNG DẦU PHƯỚC KHÁNH</div>
    </div>

    <div class="header-right">
      <div>Số phiếu: 075889</div>
      <div>Ngày: ${new Date(dataExport.export_date).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric"})}</div>
    </div>

    <div class="clear"></div>

    <div class="header">
      <div style="font-size: 14pt">
        BIÊN BẢN GIAO NHẬN KIÊM PHIẾU XUẤT KHO TỰ ĐỘNG
      </div>
      <div>(Xuất hàng ${dataExport.trans_type == 1 ? "đường bộ" : "đường thủy" })</div>
    </div>

    <br />
    <div
      class="left-text"
      style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px"
    >
      <div>
        1. Tên KH: <b>${dataExport.customer_name}</b><br />
        3. Số phương tiện: <b>${dataExport.vehicle.license_plate}</b> <br />
        5. Số CMND/CCCD: …………………………………<br />
        7. Giờ bắt đầu xuất hàng: …………… phút
      </div>
      <div>
        2. Số phiếu xuất kho/ HĐ số:........................<br />
        4. Ngày: <b>${new Date(dataExport.export_date).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric"})}</b><br />
        6. Đại diện phương tiện: ………………………………<br />
        8. Giờ kết thúc xuất hàng: …………phút
      </div>
    </div>
    <div class="section-title">I. Phần xuất hàng</div>

    <div class="left-text">
      Cần xuất số (Arm):<br />
      <span style="display: inline-block; min-width: 160px;">
        Tên bồn xuất:
      </span>
      <span style="display: inline-block; min-width: 160px;">
        Tỷ trọng bồn xuất:
      </span>
    </div>
    <table>
      <tr>
        <th style="font-size: 10pt">Thứ tự ngăn<br />(Compartment)</th>
        <th style="font-size: 10pt">Mã xuất hàng<br />(Load number)</th>
        <th style="font-size: 10pt">SL đặt trước<br />(Preset)</th>
        <th style="font-size: 10pt">Số công tơ trước xuất<br />(Total)</th>
        <th style="font-size: 10pt">Số công tơ sau xuất<br />(Total)</th>
        <th style="font-size: 10pt">SL thực xuất<br />(Gross total)</th>
        <th style="font-size: 10pt">Nhiệt độ<br />(Temperature)</th>
        <th style="font-size: 10pt">
          Nhân viên đóng cẩn<br />(Ký, ghi rõ họ tên)
        </th>
      </tr>
      ${[...dataExport.export_details]
        .sort((a, b) => {
          const slotA = dataExport.vehicle.vehicle_compartments?.find(
            (c) => c.id === a.compartment_id
          )?.slot_number ?? 0;
          const slotB = dataExport.vehicle.vehicle_compartments?.find(
            (c) => c.id === b.compartment_id
          )?.slot_number ?? 0;
          return slotA - slotB;
        })
        .map((compartment, index) => `
      <tr>
        <td>${dataExport.vehicle.vehicle_compartments?.find(
          (c) => c.id === compartment.compartment_id
        )?.slot_number}</td>
        <td>${dataExport.export_code !== null && dataExport.export_code !== undefined ? dataExport.export_code : ''}</td>
        <td>${compartment.quantity !== null && compartment.quantity !== undefined ? compartment.quantity : ''}</td>
        <td>${compartment.acc_before !== null && compartment.acc_before !== undefined ? compartment.acc_before : ''}</td>
        <td>${compartment.acc_after !== null && compartment.acc_after !== undefined ? compartment.acc_after : ''}</td>
        <td>${compartment.quantity_actual !== null && compartment.quantity_actual !== undefined ? compartment.quantity_actual : ''}</td>
        <td>${compartment.temperature !== null && compartment.temperature !== undefined ? compartment.temperature : ''}</td>
        <td></td>
      </tr>`).join('')} 
      <tr>
        <td colspan="2"><b>Tổng</b></td>
        <td><b>${dataExport.export_details.reduce((acc, compartment) => acc + compartment.quantity, 0)}</b></td>
        <td><b>${dataExport.export_details.reduce((acc, compartment) => acc + compartment.acc_before, 0)}</b></td>
        <td><b>${dataExport.export_details.reduce((acc, compartment) => acc + compartment.acc_after, 0)}</b></td>
        <td><b>${dataExport.export_details.reduce((acc, compartment) => acc + compartment.quantity_actual, 0)}</b></td>
        <td colspan="2"><b>Nhiệt độ TB: ${dataExport.export_details.reduce((acc, compartment) => acc + compartment.temperature, 0) / dataExport.export_details.length}</b></td>
      </tr>
    </table>

    <div class="section-title">II. PHẦN KIỂM TRA TẠI PHƯƠNG TIỆN TRƯỚC VÀ SAU XUẤT</div>
    <table>
      <tr>
        <th rowspan="2" style="font-size: 10pt">Hầm số</th>
        <th rowspan="2" style="font-size: 10pt">Loại hàng</th>
        <th colspan="2" style="font-size: 10pt">Nội dung kiểm tra</th>
        <th colspan="2" style="font-size: 10pt">Chiều cao đầu máy (mm)</th>
        <th rowspan="2" style="font-size: 10pt">Ghi chú</th>
      </tr>
      <tr>
        <th style="font-size: 10pt">Tình trạng khô sạch trước xuất</th>
        <th style="font-size: 10pt">Chênh lệch tấm mức sau xuất (mm)<br>(Trên ghi +, dưới ghi -)</th>
        <th style="font-size: 10pt">Trước xuất</th>
        <th style="font-size: 10pt">Sau xuất</th>
      </tr>
      ${[...dataExport.export_details]
        .sort((a, b) => {
          const slotA = dataExport.vehicle.vehicle_compartments?.find(
            (c) => c.id === a.compartment_id
          )?.slot_number ?? 0;
          const slotB = dataExport.vehicle.vehicle_compartments?.find(
            (c) => c.id === b.compartment_id
          )?.slot_number ?? 0;
          return slotA - slotB;
        })
        .map((compartment, index) => `
      <tr>
        <td>${dataExport.vehicle.vehicle_compartments?.find(
          (c) => c.id === compartment.compartment_id
        )?.slot_number}</td>
        <td>${compartment.product_name}</td>
        <td></td>
        <td></td>
        <td></td>
        <td></td>
        <td></td>
      </tr>
      `).join('')}
    </table>
  
    <!-- Bảng 2 -->
    <div class="section-title">III. PHẦN NIÊM PHONG VÀ NHẬN MẪU</div>
    <table>
      <tr>
        <th style="font-size: 10pt">Vị trí niêm</th>
        <th style="font-size: 10pt">Mã số niêm</th>
        <th style="font-size: 10pt">Số lượng</th>
      </tr>
      <tr>
        <td style="text-align:left;">Các hầm hàng</td>
        <td></td>
        <td></td>
      </tr>
      <tr>
        <td style="text-align:left;">Các lỗ vết</td>
        <td></td>
        <td></td>
      </tr>
      <tr>
        <td style="text-align:left;">Các lỗ đo</td>
        <td></td>
        <td></td>
      </tr>
      <tr>
        <td style="text-align:left;">Vị trí khác</td>
        <td></td>
        <td></td>
      </tr>
      <tr>
        <td style="text-align:left;">Niêm mẫu (lưu kho giao PT)</td>
        <td></td>
        <td></td>
      </tr>
    </table>
  
    <!-- Chữ ký -->
    <table class="no-border" style="margin-top: 12px; text-align:center; width:100%;">
      <tr>
        <td style="font-size: 10pt"><b>Công nhân niêm</b></td>
        <td style="font-size: 10pt"><b>P.QLHH</b></td>
        <td style="font-size: 10pt"><b>Đội bảo vệ - PCCC</b></td>
        <td style="font-size: 10pt"><b>Phương tiện</b></td>
      </tr>
    </table>
  </body>
</html>
    `;
}

export function createPhieuXuatKhoIframe(
  containerId,
  width = "100%",
  height = "800px",
  dataExport
) {
  const htmlContent = generatePhieuXuatKhoHTML(dataExport);
  const blob = new Blob([htmlContent], { type: "text/html" });
  const url = URL.createObjectURL(blob);

  let container = document.getElementById(containerId);
  if (!container) {
    container = document.createElement("div");
    container.id = containerId;
    container.style.width = "100%";
    container.style.minHeight = "600px";
    container.style.display = "none";
    document.body.appendChild(container);
  }

  // Clear container
  container.innerHTML = "";

  // Create iframe
  const iframe = document.createElement("iframe");
  iframe.src = url;
  iframe.width = width;
  iframe.height = height;
  iframe.style.border = "1px solid #ccc";
  iframe.style.borderRadius = "4px";

  container.appendChild(iframe);

  iframe.onload = function () {
    // Gọi print sau khi iframe load
    iframe.contentWindow.print();

    // Cleanup khi người dùng in hoặc huỷ
    const cleanup = () => {
      if (container.parentNode) {
        container.parentNode.removeChild(container);
      }
      URL.revokeObjectURL(url);
      window.removeEventListener("afterprint", cleanup);
    };

    // Lắng nghe sự kiện afterprint ở window cha (an toàn hơn contentWindow)
    window.addEventListener("afterprint", cleanup);
  };

  return iframe;
}
