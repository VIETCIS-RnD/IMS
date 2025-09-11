import { imageLogoPetimexBase64 } from "../imageBase64";
export function generateMauNiemPhongHTML() {
  return `
<!DOCTYPE html>
<html lang="vi">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Biên bản lấy mẫu, niêm phong, bàn giao mẫu, hẹ hẹ</title>
    <style>
      @page {
        size: A4;
        margin: 8mm 5mm 8mm 5mm;
      }
      body {
        font-family: "Times New Roman", Times, serif;
        color: #000;
      }
      .container {
        width: 210mm;
        margin: 0 auto;
        padding: 12mm;
      }

      /* Header table */
      .header-table {
        width: 100%;
        border-collapse: collapse;
        table-layout: fixed;
      }
      .header-table td {
        border: 1px solid #000;
        vertical-align: middle;
      }
      .logo {
        width: 120px;
        padding: 8px;
      }
      .title-box {
        color: #d40000;
        text-align: center;
        font-weight: bold;
        font-size: 18px;
        line-height: 1.05;
      }
      .meta {
        font-size: 13px;
        padding: 8px;
      }
      .meta .small {
        font-size: 12px;
      }

      /* Two-column organiser under header */
      .top-row {
        display: flex;
        justify-content: space-between;
        margin-top: 10px;
      }
      .left-top {
        width: 55%;
        font-weight: bold;
      }
      .right-top {
        text-align: right;
        width: 42%;
      }
      .right-top .location {
        color: #1e5dc7;
      }

      /* Main title */
      .main-title {
        text-align: center;
        margin-top: 8px;
      }
      .main-title h1 {
        font-size: 22px;
        margin: 0;
        font-weight: bold;
      }
      .main-sub {
        color: #1e5dc7;
        margin-top: 6px;
      }
      .blue {
      color: #1e5dc7;
      font-weight: bold;
    }
      /* Form area */
      .form {
        margin-top: 12px;
        font-size: 15px;
      }
      .form ol {
        padding-left: 22px;
      }
      .form li {
        margin: 6px 0;
      }

      .fields {
        display: flex;
        gap: 12px;
        align-items: center;
      }
      .dot-line {
        display: inline-block;
        border-bottom: 1px dotted #000;
        min-width: 200px;
        padding: 0 4px;
      }
      .short-dot {
        min-width: 60px;
      }

      .checkbox {
        display: inline-block;
        width: 16px;
        height: 16px;
        border: 1px solid #000;
        vertical-align: middle;
        margin-right: 6px;
      }

      /* Table like rows for specific items */
      .two-cols {
        display: flex;
        gap: 20px;
      }
      .col {
        flex: 1;
      }

      /* Footer small text */
      .small-note {
        font-size: 12px;
      }

      /* Printable friendly */
      @media print {
        .container {
          padding: 0;
        }
      }
      table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 12px;
      }
      table,
      th,
      td {
        border: 1px solid #000;
      }
      th,
      td {
        padding: 6px;
        text-align: center;
      }
      .sign {
      width: 50%;
      text-align: center;
      display: inline-block;
      vertical-align: top;
      margin-top: 10px;
    }
    .footer {
      font-size: 12px;
      
    }
    </style>
  </head>
  <body>
    <div class="container">
      <!-- Header table similar to image -->
      <table class="header-table">
        <tr>
          <td style="width: 120px; text-align: center; padding: 8px">
            <!-- Placeholder logo -->
            <img src="${imageLogoPetimexBase64}" alt="Logo" style="width: 100%; height: 80px; margin-top: 10px;">
          </td>
          <td style="text-align: center; padding: 6px">
            <div class="title-box">
              BIÊN BẢN LẤY MẪU,<br />NIÊM PHONG, BÀN GIAO MẪU<br />VÀ CAM KẾT
              CHẤT LƯỢNG
            </div>
          </td>
          <td style="width: 220px; padding: 6px">
            <div style="font-size: 13px">
              <div style="display: flex; justify-content: space-between">
                <span>Mã hiệu</span><span>BM 01-QT1/PK</span>
              </div>
              <div style="display: flex; justify-content: space-between">
                <span>Lần ban hành</span><span>02</span>
              </div>
              <div style="display: flex; justify-content: space-between">
                <span>Ngày ban hành</span><span>31/07/2021</span>
              </div>
            </div>
          </td>
        </tr>
      </table>

      <div class="top-row">
        <div class="left-top">
          CN CÔNG TY CP TMDK ĐỒNG THÁP<br />
          TỔNG KHO XĂNG DẦU PHƯỚC KHÁNH
        </div>
        <div class="right-top">
          <div style="font-weight: bold">
            CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
          </div>
          <div style="text-align: center">Độc Lập - Tự Do - Hạnh Phúc</div>
          <div class="location" style="text-align: center">
            Đồng nai, ngày ..... tháng ...... năm 20....
          </div>
        </div>
      </div>

      <div class="main-title">
        <h1>
          BIÊN BẢN LẤY MẪU, NIÊM PHONG, BÀN GIAO MẪU<br />VÀ CAM KẾT CHẤT LƯỢNG
        </h1>
        <div style="margin-top: 8px">
          Số: <span class="dot-line" style="min-width: 260px"></span>
        </div>
      </div>

      <div class="form">
        <ol>
          <li>
            <div style="display: flex; align-items: flex-start;">
              <span style="display: inline-block; min-width: 160px; margin-top: 6px;">Tên, loại xăng dầu:</span>
              <div class="fields" style="margin-top: 6px; display: flex; gap: 16px;">
                <label style="display: flex; align-items: center; gap: 6px;">
                  <span class="checkbox"></span>
                  Xăng E5 RON92-II
                </label>
                <label style="display: flex; align-items: center; gap: 6px;">
                  <span class="checkbox"></span>
                  Xăng RON95-III
                </label>
                <label style="display: flex; align-items: center; gap: 6px;">
                  <span class="checkbox"></span>
                  Dầu DO 0,05S
                </label>
              </div>
            </div>
          </li>
          <li>
            Nguồn hàng: Tổng Kho Xăng Dầu Phước Khánh &nbsp;&nbsp; Bồn:
            <span class="dot-line short-dot"></span>
          </li>
          <li>
            <div style="display: flex; align-items: flex-start;">
              <span style="display: inline-block; min-width: 160px;">Phương pháp lấy mẫu:</span>
              <div style="flex: 1;">
                <div style="display: flex; gap: 32px;">
                  <label style="display: flex; align-items: center; gap: 6px;">
                    <span class="checkbox"></span> Lấy mẫu tại vị trí cấp phát
                  </label>
                  <label style="display: flex; align-items: center; gap: 6px; margin-left: 20px;">
                    <span class="checkbox"></span> Lấy mẫu di động
                  </label>
                </div>
                <div style="display: flex; gap: 32px; margin-top: 6px;">
                  <label style="display: flex; align-items: center; gap: 6px;">
                    <span class="checkbox"></span> Lấy mẫu bằng dụng cụ MMC
                  </label>
                  <label style="display: flex; align-items: center; gap: 6px;">
                    <span class="checkbox"></span> Lấy mẫu cục bộ
                  </label>
                </div>
              </div>
            </div>
          </li>
          <li>
            Tiêu chuẩn công bố áp dụng:
            <em>TCCS 01:2016/PETIMEX và TCCS 03:2016/PETIMEX</em>
          </li>
          <li>
            Tên khách hàng nhận xăng dầu:
            <span class="dot-line" style="min-width: 340px"></span>
          </li>
          <li>
            Loại phương tiện vận chuyển, biển kiểm soát (tên phương tiện):
            <div style="margin-top: 6px">
              <label
                ><span class="checkbox"></span>Xe bồn:
                <span class="dot-line short-dot" style="min-width: 180px"></span
              ></label>
              &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span class="checkbox"></span
              >Sà lan:
              <span class="dot-line short-dot" style="min-width: 160px"></span>
            </div>
          </li>
          <li>
            <div style="display: flex; align-items: flex-start;">
              <span style="display: inline-block; min-width: 260px; margin-right: 10px;">Số niêm phong trên phương tiện vận chuyển:</span>
              <div style="flex: 1;">
                <div style="display: flex;">
                  <span class="dot-line short-dot" style="min-width: 120px; margin-bottom: 3px;"></span>
                  <span style="margin-left: 8px;">Niêm chì</span>
                </div>
                <div style="display: flex;">
                  <span class="dot-line short-dot" style="min-width: 120px; margin-bottom: 3px;"></span>
                  <span style="margin-left: 8px;">Niêm nhựa: (từ</span>
                  <span class="dot-line short-dot" style="min-width: 60px; margin: 0 4px; margin-bottom: 3px;"></span>
                  <span>đến</span>
                  <span class="dot-line short-dot" style="min-width: 60px; margin: 0 4px; margin-bottom: 3px;"></span>
                  <span>)</span>
                </div>
              </div>
            </div>
          </li>
          <li>
            Số mẫu lấy (02 mẫu) được chứa trong 02 bình: kho giao hàng, phương
            tiện vận chuyển giữ và giao lại cho bên nhận hàng, mỗi đơn vị lưu 01
            mẫu (bình), cụ thể như sau:
            <div style="margin-top: 6px;">
                <div style="width: 90%; margin: 0 auto;">
                    <table>
                        <tr>
                          <th rowspan="2">Tên hàng hóa</th>
                          <th colspan="2">Số niêm phong mẫu lưu</th>
                        </tr>
                        <tr>
                          <th>Kho giao hàng</th>
                          <th>
                            Phương tiện vận chuyển giữ<br />và giao lại cho bên nhận
                            hàng
                          </th>
                        </tr>
                        <tr>
                          <td style="text-align: left">Xăng E5 RON92-II</td>
                          <td></td>
                          <td></td>
                        </tr>
                        <tr>
                          <td style="text-align: left">Xăng RON95-III</td>
                          <td></td>
                          <td></td>
                        </tr>
                        <tr>
                          <td style="text-align: left">Dầu DO 0,05 S</td>
                          <td></td>
                          <td></td>
                        </tr>
                        <tr>
                          <td style="text-align: left">……………..</td>
                          <td></td>
                          <td></td>
                        </tr>
                      </table>
                </div>
            </div>
          </li>
          <li>
            Mức chất lượng:
            <div style="margin-top: 6px;">
            <span class="blue">- Công Ty CP TM Dầu Khí Đồng Tháp - Tổng Kho Xăng Dầu Phước Khánh</span>
            cam kết chất lượng mặt hàng xuất cho khách hàng <span class="dot-line long-dot"></span><br>
            <i>(kèm theo bình mẫu/chai mẫu có số niêm phong như trên)</i> phù hợp tiêu chuẩn công bố áp dụng 
            số: 19/QĐ-TMDK và yêu cầu kỹ thuật quy định tại quy chuẩn kỹ thuật quốc gia <i>(đối với xăng dầu thuộc phạm vi điều chỉnh của QCVN)</i>.
          </div>
        
          <div style="margin-top: 6px;">
            <span class="blue">- Công Ty CP TM Dầu Khí Đồng Tháp - Tổng Kho Xăng Dầu Phước Khánh</span> 
            chịu trách nhiệm trước pháp luật về những nội dung đã cam kết nêu trên.
          </div>
        
          <div style="margin-top: 6px;">
            - Biên bản này được lập thành 03 bản, mỗi bên <i>(kho giao hàng, phương tiện vận chuyển, bên nhận hàng)</i> 
            lưu 01 bản và có giá trị pháp lý như nhau.
          </div>
          </li>
        </ol>

      <div style="height: 5px"></div>

      <div style="margin: 0 auto;">
        <div style="display: flex; justify-content: space-between; width: 100%;">
          <div class="sign">
            <b>ĐĐ.PHƯƠNG TIỆN VẬN CHUYỂN</b><br><br><br><br>
            <div class="dotted"></div>
          </div>
          <div class="sign">
            <b>ĐĐ.KHO GIAO HÀNG</b><br><br><br><br>
            <div class="dotted"></div>
          </div>
        </div>
      </div>
    <div style="border-top: 1px solid black; margin-top: 40px; margin-bottom: 10px;"></div>
      <div class="footer" style="text-align: center; display: flex; justify-content: space-between;">
        <i>
          BM 01-QT1/PK _ BB lấy mẫu, niêm phong, bàn giao mẫu & CKCL
        </i>
        <i>Lần ban hành: 02</i>
        <i>Ngày ban hành: 31/07/2021</i>
      </div>
    </div>
  </body>
</html>
  `;
}

export function createMauNiemPhongIframe(
  containerId,
  width = "100%",
  height = "800px"
) {
  const htmlContent = generateMauNiemPhongHTML();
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

  // Clean up URL when iframe is removed
  iframe.onload = function () {
    // Khi iframe đã load xong, gọi lệnh in luôn
    iframe.contentWindow.print();
    // Sau khi in xong, xóa iframe và giải phóng URL
    iframe.contentWindow.onafterprint = function () {
      if (container.parentNode) {
        container.parentNode.removeChild(container);
      }
      URL.revokeObjectURL(url);
    };
  };

  return iframe;
}
