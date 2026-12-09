// Dữ liệu lộ trình Revit Residence Lab. Nguồn: artifact "Revit Residence Lab" (mảng W, LAW, FACTS, REL).
// Bảng mã BEP không nằm trong dữ liệu này: nạp từ file bep-codes.json trên máy bạn (xem README).
// và tab "Căn cứ pháp lý" của tài liệu giáo trình (mã N1–N9).
window.RRL_DATA = (() => {
const STAGES=[
 ["0","Chuẩn bị","Template, thư mục, khung tên"],
 ["1","Nền tảng","Giao diện, view, level, trục"],
 ["2","Mô hình kiến trúc","Tường, sàn, mái, cửa, thang"],
 ["3","Ra bản vẽ","Ghi chú, thống kê, sheet"],
 ["4","Family","Cửa, thiết bị, tag"],
 ["5","Phối hợp","Kết cấu, điện nước"],
 ["6","Nâng cao","Template riêng, Dynamo, QA/QC"]];

// [giai đoạn, tuần, tiêu đề, [việc], bài tập nhà phố NP01, đầu ra]
const W=[
[0,0,"Thiết lập dự án và template",["Đặt đơn vị: mm cho chiều dài, m² cho diện tích (Manage › Project Units)","Tạo cây thư mục rút gọn từ BEP: 00.DOC, 01.WIP, 02.Incoming, 03.Export, 04.Archived","Đặt tên thư mục tài liệu đến, đi: YYYYMMDD-Người gửi nội dung (BEP tr.6)","Chọn bộ phím tắt, xuất KeyboardShortcuts.xml để mang sang máy khác","Bật nhắc lưu, đặt số bản sao lưu (Options › General)","Dựng khung tên A1 và A3 có ô ký người thiết kế, kiểm tra, chủ trì, chủ nhiệm (Điều 18 NĐ 217)"],"Tạo thư mục dự án NP01 và file NP01_A.rvt từ Architectural Template.","Một file template .rte có đơn vị đúng, khung tên A1, A3."],
[1,1,"Giao diện và cách Revit tổ chức dữ liệu",["Ribbon, Project Browser, Properties, View Control Bar","Phân biệt Category, Family, Type, Instance","Ba loại family: System, Loadable, In-place và khi nào dùng","Lệnh sửa: Align, Offset, Trim, Move, Rotate, Mirror, Array"],"Dựng vài bức tường và cửa trên mặt bằng trống; đổi một type rồi quan sát mọi instance đổi theo.","Giải thích được bằng lời: đổi type khác đổi instance thế nào."],
[1,2,"View, level và lưới trục",["Level đặt tên L01…LR, LT (tum); khóa bằng Pin","Cốt kép FFL hoàn thiện, SFL kết cấu thấp hơn 50–70 mm (BEP tr.31)","Các loại view: Floor Plan, Ceiling Plan, Elevation, Section, 3D, Callout, Legend","View Range, Visibility/Graphics, View Template, Detail Level, Scale","Crop Region, Scope Box"],"Lập lưới trục và level cho nhà phố 5 × 20 m, 4 tầng và tum.","File NP01_A.rvt có trục, level đúng tên và cao độ."],
[1,3,"Link CAD và dựng khối đơn giản",["Link CAD làm nền, đúng vị trí và đơn vị","Project Base Point tại giao trục A-1, cốt ±0.000 (BEP tr.31)","Survey Point, Shared Coordinates: hiểu để link file không lệch"],"Link mặt bằng DWG, dựng thử nhà 2 tầng đơn giản có mặt bằng, mặt đứng, mặt cắt, 3D.","Nhà 2 tầng thử nghiệm đủ 4 loại view."],
[2,4,"Tường",["Type Properties, Edit Structure cho tường nhiều lớp","Đặt tên type theo mã BEP: WA_M15-CAH90-M15, WA_M15-TCS220-M15","Lớp ốp hoàn thiện WF, ví dụ WA_WF-G10_300x600 cho WC","Join Geometry và thứ tự chồng lớp"],"Dựng toàn bộ tường bao, tường ngăn 4 tầng nhà phố.","Thư viện 4–6 type tường đặt tên đúng mã."],
[2,5,"Sàn và mái",["Floor nhiều lớp, đặt tên FA_M40-FT10_300x600 (BEP tr.39)","Hạ cốt khu WC, logia, sân thượng","Shape Editing tạo dốc thoát nước","Roof by Footprint, by Extrusion; mái bằng sân thượng"],"Dựng sàn các tầng, sân thượng, mái tum.","Sàn và mái đúng cốt, có dốc thoát nước."],
[2,6,"Cửa và vách kính",["Door, Window: đặt, đổi type, Sill Height","Mã cửa DA nhôm, DW gỗ, DS thép (BEP tr.40)","Curtain Wall, Grid, Mullion, Panel; tường kính WG_GL-H55_150"],"Đặt cửa đi, cửa sổ, vách kính mặt tiền.","Mặt tiền có cửa và vách kính đúng kích thước."],
[2,7,"Cầu thang, lan can, giếng trời",["Stair by Component: chiều cao bậc, bề rộng mặt bậc theo quy chuẩn","Railing: tạo type lan can cầu thang, ban công","Lỗ mở sàn cho thang và giếng trời (Shaft Opening)"],"Dựng cầu thang 4 tầng, lan can, giếng trời.","Cầu thang chạy đúng từ L01 lên tum."],
[2,8,"Trần, phòng và diện tích",["Ceiling: trần thạch cao CA_CG, trần chịu ẩm WC","Room: đặt tên, đánh số; mọi phòng phải kín","Area: diện tích sàn xây dựng và diện tích sử dụng từng phòng","Manage › Review Warnings: xử lý cảnh báo chồng lấn"],"Đặt phòng, trần cho cả 4 tầng; lập bảng diện tích.","Mô hình kiến trúc đầy đủ, không còn cảnh báo chồng lấn."],
[3,9,"Ghi chú và kích thước",["Text, Dimension, Spot Elevation theo tỉ lệ 1/50 và 1/100","Tag cửa, phòng, tường, sàn; Multi-Category Tag","Keynote theo hệ C, D, F, K, LH, R, RL, SE, TI, WI, WP (BEP tr.40)","Object Styles, Line Weights, Line Styles"],"Dựng bộ ghi chú chuẩn và áp lên mặt bằng tầng 1.","Mặt bằng tầng 1 ghi chú đủ, đúng nét."],
[3,10,"Mặt bằng, mặt đứng, mặt cắt",["Mặt bằng các tầng: kích thước 3 lớp, cao độ, tên phòng, diện tích","Mặt bằng trần, lát sàn, mái","Mặt đứng, mặt cắt: nét cắt, cao độ, vật liệu, trục"],"Ra đủ mặt bằng 4 tầng, 2 mặt đứng, 2 mặt cắt vuông góc qua thang.","Bộ bản vẽ chính của nhà phố."],
[3,11,"Chi tiết",["Nguyên tắc BEP: dựng 3D thứ ảnh hưởng không gian và khối lượng, vẽ 2D chi tiết rất nhỏ","Callout, Drafting View","Detail Component, Filled Region, Masking Region, Repeating Detail","Legend ký hiệu"],"Vẽ chi tiết WC, cầu thang, lan can, chống thấm sân thượng (WP).","4 bản chi tiết tỉ lệ 1/20–1/5."],
[3,12,"Thống kê",["Schedule cửa: mã hiệu, kích thước, số lượng, vật liệu","Bảng hoàn thiện phòng, bảng diện tích","Material Takeoff: khối lượng sơ bộ và giới hạn của nó","Sheet List làm danh mục bản vẽ"],"Lập thống kê cửa, hoàn thiện, diện tích cho nhà phố.","Schedules khớp 100% với mô hình."],
[3,13,"Sheet và xuất hồ sơ",["Số bản vẽ AC.NN.NN cho phương án, ACD.NN.NNN cho thi công (BEP tr.7)","Mã phiên bản P01 nội bộ, C01 phát hành (BEP tr.34)","Danh mục bản vẽ xin phép: mặt bằng trên lô đất, các tầng, mặt đứng, mặt cắt chính, móng kèm đấu nối điện nước (Điều 60 NĐ 217)","Xuất PDF theo bộ, DWG với Export Setup đúng layer"],"Dàn sheet bộ ACD và bộ xin phép; xuất PDF, DWG.","Bộ hồ sơ kiến trúc mở được, đọc được trên máy khác."],
[4,14,"Family cơ bản",["Chọn template đúng category","Reference Plane, kích thước, khóa (Lock)","Parameter Type và Instance, công thức"],"Làm family bàn đơn giản có parameter dài, rộng.","Family đổi kích thước không vỡ hình."],
[4,15,"Hình khối và hiển thị family",["Extrusion, Blend, Sweep, Revolve, Void","Subcategory, Visibility theo Coarse, Medium, Fine","Hiển thị đúng ở cả 2D và 3D"],"Làm family lavabo có ký hiệu 2D riêng cho mặt bằng.","Family hiển thị đúng mọi mức chi tiết."],
[4,16,"Family cho nhà dân",["Cửa nhôm kính, cửa cuốn, vách kính: số cánh, vật liệu khung, mã hiệu","Đặt tên AV_DA_CuaNhomKinh-900x2200 (BEP tr.40)","Nested và Shared Family"],"Làm 4 family cửa và 3 family thiết bị vệ sinh, bếp.","Bộ family cửa tham số dùng cho nhà phố."],
[4,17,"Tag và thư viện",["Family tag cửa, phòng, cao độ; Generic Annotation","Shared Parameter file dùng chung","Mỗi family ≤ 3 MB (BEP tr.42); xếp thư mục theo category"],"Gom thư viện 10–15 family vào thư mục 04.Families.","Thư viện family của riêng bạn."],
[5,18,"Liên kết mô hình",["Link Revit kết cấu, MEP; Acquire hoặc Shared Coordinates","Copy/Monitor level và trục","Tên file: NP01_A.rvt, NP01_S.rvt, NP01_M.rvt"],"Link một mô hình kết cấu mẫu vào nhà phố.","Ba file khớp trục và cao độ."],
[5,19,"Phối hợp với kết cấu",["Kiến trúc không dựng cột, dầm, sàn BTCT, chỉ link (BEP tr.33)","Đối chiếu cao độ, tiết diện, lỗ mở sàn","Ghi vấn đề bằng ghi chú, không sửa mô hình bộ môn khác"],"Lập danh sách vấn đề giữa kiến trúc và kết cấu.","Biên bản vấn đề phối hợp."],
[5,20,"Phối hợp với điện nước",["Hộp kỹ thuật, lỗ xuyên sàn, ống đi qua dầm","Cao độ trần sau khi trừ ống","Bố trí thiết bị điện, vệ sinh khớp mặt bằng"],"Kiểm tra trần tầng 2 với ống thoát nước WC tầng 3.","Cao độ trần chốt được theo ống."],
[5,21,"Kiểm tra va chạm và xuất file",["Interference Check","Xuất IFC, DWG cho đối tác; kiểm tra layer, tỉ lệ, đơn vị","Worksets: chỉ học để biết, dùng khi nhóm từ 2 người"],"Chạy kiểm tra va chạm kiến trúc với kết cấu.","Báo cáo va chạm và danh sách đã xử lý."],
[6,22,"Template riêng, phần 1",["Gom View Template, Filter, Line Style, kiểu chữ vào template","Nhóm view: 00.A thao tác, ACD hồ sơ (BEP tr.37)"],"Tách cấu hình từ NP01 thành template NP-Template.rte.","Bản nháp template."],
[6,23,"Template riêng, phần 2",["Thêm title block, schedule mẫu, sheet mẫu, family","Thử template trên dự án mới, ghi lại chỗ phải sửa tay"],"Mở dự án mới từ template, đo thời gian đến khi ra mặt bằng đầu tiên.","Template dùng được cho dự án thứ hai."],
[6,24,"Cải tạo và phương án",["Phase và Phase Filter: hiện trạng, phá dỡ, xây mới","Design Options: so sánh phương án mặt bằng"],"Làm phương án cải tạo tầng 1 nhà phố thành mặt bằng kinh doanh.","Bản vẽ hiện trạng, phá dỡ, xây mới."],
[6,25,"Dynamo, phần 1",["Node, wire, list; đọc ghi parameter","Đánh số phòng tự động"],"Script đánh số phòng theo tầng.","Script Dynamo chạy được."],
[6,26,"Dynamo, phần 2 và add-in",["Đổi tên view, sheet hàng loạt; xuất schedule ra Excel","Chọn add-in, kiểm tra có hỗ trợ Revit 2027"],"Script đổi tên view theo quy tắc ACD.","Bộ 2–3 script nhỏ."],
[6,27,"Quản lý chất lượng mô hình",["Audit, Purge Unused, Review Warnings","0 CAD import, không In-place lặp lại (BEP tr.42)","Tự kiểm theo checklist sau ít nhất 1 ngày, hoặc nhờ đồng nghiệp","Viết một trang quy trình BIM cho dự án nhà dân"],"Chạy checklist phát hành trên NP01 và sửa đến khi đạt.","Bộ hồ sơ NP01 phát hành bản C01."]];

// [giai đoạn, nội dung, bắt buộc?, căn cứ]
const LAW=[
 ["1. Đầu vào","Giấy tờ đất, đo hiện trạng, thông tin quy hoạch","Có","Luật Đất đai, quy hoạch địa phương"],
 ["2. Phương án kiến trúc","Công năng, mặt bằng, phối cảnh để chủ nhà duyệt","Không, thông lệ nghề","Hợp đồng thiết kế"],
 ["3. Bản vẽ xin phép","Danh mục theo Điều 60 khoản 3 NĐ 217","Khi thuộc diện phải xin phép","Luật XD 2025 Đ43–44; NĐ 217 (N2, N4)"],
 ["4. Bản vẽ thi công","Kiến trúc, kết cấu, điện nước, chi tiết","Có; nhà ở riêng lẻ không phải lập chỉ dẫn kỹ thuật","NĐ 217 Đ18, Đ23, Đ24; NĐ 207 Đ10 (N2, N3)"],
 ["5. Thẩm tra, PCCC","Chủ nhà tự kiểm soát; thẩm tra, PCCC khi thuộc diện","Khi thuộc diện","Luật XD 2025 Đ26, Đ29; Luật PCCC 2024 (N1, N6)"],
 ["6. Thi công","Bàn giao, giám sát tác giả, điều chỉnh","Có phần quản lý chất lượng","NĐ 207/2026 (N7)"]];

const FACTS=[
 ["Ai được tự thiết kế","Chủ nhà tự thiết kế khi đồng thời: dưới 3 tầng, không hầm, tổng sàn dưới 250 m², cao dưới 12 m. Nhà dưới 7 tầng hoặc có 1 hầm còn lại phải do tổ chức, cá nhân có chuyên môn thiết kế.","NĐ 207 Đ10 k2 (N3)"],
 ["Ai cấp phép, bao lâu","UBND cấp xã cấp phép nhà ở riêng lẻ; cấp mới 7 ngày làm việc.","NĐ 217 Đ53, Đ54 (N2)"],
 ["Miễn giấy phép","Nhà dưới 7 tầng, tổng sàn dưới 500 m² ở nhiều khu vực; không áp dụng ở khu có quy chế kiến trúc, khu phát triển đô thị… Còn mâu thuẫn giữa các nguồn, cần đọc toàn văn Điều 43.","Luật XD 2025 Đ43 k2 (N4)"],
 ["Khung tên bắt buộc có","Chữ ký người thiết kế, người kiểm tra, chủ trì, chủ nhiệm thiết kế.","NĐ 217 Đ18 (N2)"]];

// [mã, nguồn, url, mức độ đọc, nội dung chính, dùng ở mục]
const SRC=[
 ["N1","Luật Xây dựng 135/2025/QH15, tài liệu giới thiệu của Bộ Xây dựng","https://www.moc.gov.vn/Images/editor/files/Phobienphapluat/2026/Tai%20lieu%20gioi%20thieu%20noi%20dung%20co%20ban%20cua%20Luat%20XD.pdf","Đã mở (tài liệu giới thiệu, ít ghi số Điều)","Thông qua 10/12/2025; hiệu lực 01/7/2026, riêng một số khoản từ 01/01/2026; bỏ thẩm định thiết kế triển khai tại cơ quan chuyên môn, chủ đầu tư tự thẩm định; cơ quan chuyên môn chỉ kiểm soát an toàn, PCCC, quy chuẩn, quy hoạch, hạ tầng.","Ai quy định; giai đoạn 5"],
 ["N2","Nghị định 217/2026/NĐ-CP, toàn văn trên cổng TP Hải Phòng","https://cdn.haiphong.gov.vn/gov-hpg/6866/tintuc/2026/7/nghi-dinh-217_2026_nd-cp639189458744453590.pdf","Đã mở (khoảng 2/3 văn bản)","Ban hành 19/6/2026, thay NĐ 175/2024. Đ18: hồ sơ, khung tên có chữ ký 4 người; Đ23 k1: thành phần bản vẽ thi công; Đ24 k2: nhà ở riêng lẻ không phải lập chỉ dẫn kỹ thuật; Đ53: UBND cấp xã cấp phép; Đ54: cấp mới 7 ngày làm việc; Đ60 k3 điểm a: danh mục bản vẽ xin phép.","Giai đoạn 3, 4; checklist"],
 ["N3","Nghị định 207/2026/NĐ-CP, tin Lao Động và Thư viện Pháp luật","https://news.laodong.vn/bat-dong-san/nhieu-quy-dinh-moi-ve-xay-dung-nha-o-rieng-le-tu-172026-1719755.ldo","Đoạn trích (nhiều nguồn khớp nhau)","Ban hành 15/6/2026; Đ10 k2: chủ nhà tự thiết kế khi đồng thời dưới 3 tầng, không hầm, tổng sàn dưới 250 m², cao dưới 12 m; nhà dưới 7 tầng hoặc có 1 hầm phải do người có chuyên môn thiết kế.","Ai được làm thiết kế"],
 ["N4","Khi giấy phép xây dựng không còn là cửa ải, VCCI","https://www.vcci.com.vn/news/khi-giay-phep-xay-dung-khong-con-la-cua-ai-voi-nguoi-dan","Đã mở","Khoản 2 Điều 43 Luật: miễn phép nhà dưới 7 tầng, tổng sàn dưới 500 m²; không áp dụng ở khu chức năng, khu phát triển đô thị, khu có quy chế quản lý kiến trúc…; nhà hộ gia đình không phải thông báo khởi công.","Giai đoạn 3"],
 ["N5","Hướng dẫn cấp phép nhà ở riêng lẻ tại TP.HCM, Tiền Phong","https://tienphong.vn/xay-dung-nha-o-rieng-le-tai-tphcm-nop-ho-so-truc-tuyen-giai-quyet-trong-7-ngay-post1859425.tpo","Đã mở","Hồ sơ: đơn, giấy tờ đất, hồ sơ thiết kế; gia hạn tối đa 2 lần, mỗi lần 12 tháng; nộp qua Cổng Dịch vụ công quốc gia; nhà từ 7 tầng hoặc 2 hầm thêm yêu cầu PCCC.","Giai đoạn 3"],
 ["N6","Thẩm định, phê duyệt thiết kế từ 01/7/2026, Thư viện Pháp luật","https://thuvienphapluat.vn/phap-luat-nha-dat/quy-dinh-tham-dinh-phe-duyet-thiet-ke-xay-dung-tu-0172026-nhu-the-nao-16501.html","Đoạn trích","Điều 29 Luật: chủ đầu tư thẩm định, kiểm soát, phê duyệt thiết kế triển khai; khoản 5 Điều 26: công trình phải thẩm tra thiết kế.","Giai đoạn 5"],
 ["N7","Sáu nghị định hướng dẫn Luật Xây dựng, Forvis Mazars","https://www.forvismazars.com/vn/vi/an-pham-su-kien/cap-nhat-ve-viet-nam/goc-nhin-chuyen-mon/cap-nhat-luat-xay-dung-viet-nam-2026","Đoạn trích","6 nghị định hiệu lực 01/7/2026; NĐ 207/2026 về chất lượng, thi công, bảo trì.","Giai đoạn 6"],
 ["N8","TCVN 13967:2024, Thư viện Pháp luật","https://thuvienphapluat.vn/phap-luat-nha-dat/yeu-cau-chung-ve-thiet-ke-doi-voi-nha-o-rieng-le-la-nha-o-doc-lap-nhu-the-nao-7223.html","Đoạn trích, bài viết thời luật cũ","TCVN 13967:2024: yêu cầu chung thiết kế nhà ở riêng lẻ; QCVN 10:2024/BXD: công trình đảm bảo tiếp cận sử dụng.","Ai quy định"],
 ["N9","Văn bản hợp nhất Luật Xây dựng, LuatVietnam","https://luatvietnam.vn/van-ban/xem-truoc-file-db0998f0-15f9-7f00-86b9-26138f31b227","Đoạn trích","Luật số 24/2026/QH16 (24/8/2026) đã sửa đổi, bổ sung Luật Xây dựng 2025.","Cần kiểm tra lại"]];

const REL=[
 "Bìa, mục lục, danh mục bản vẽ tự động từ Sheet List",
 "Thuyết minh và bảng chỉ tiêu: diện tích xây dựng, mật độ, hệ số, chiều cao",
 "Tổng mặt bằng, vị trí trên lô đất, khoảng lùi, chỉ giới",
 "Mặt bằng các tầng, trần, mái, lát sàn",
 "Mặt đứng và ít nhất 2 mặt cắt vuông góc, một mặt qua thang",
 "Chi tiết: cầu thang, lan can, WC, mái, chống thấm",
 "Thống kê cửa, hoàn thiện phòng khớp mô hình",
 "Kết cấu, điện nước đã đối chiếu lỗ mở và cao độ",
 "PCCC khi công trình thuộc diện",
 "Số bản vẽ đúng AC hoặc ACD; mã phiên bản đúng",
 "Khung tên đủ chữ ký người thiết kế, kiểm tra, chủ trì, chủ nhiệm",
 "Purge Unused, Review Warnings đã xử lý",
 "Mọi Room kín; không CAD import; family ≤ 3 MB",
 "Mở lại PDF, DWG trên máy khác: đúng tỉ lệ, đúng font"];

return {STAGES,W,LAW,FACTS,SRC,REL};
})();
