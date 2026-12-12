// Hướng dẫn kèm từng tuần: lưu ý quan trọng, hình minh họa, video.
// Khóa là số tuần (W[i][1]). Mỗi tuần:
//   tips: [[loại, nội dung]]  loại: "loi" lỗi hay gặp, "meo" mẹo, "kt" kiểm tra trước khi sang tuần sau
//   figs: [{src, w, h, alt, cap, by, from}]  src: đường dẫn trong app (img/...), by: "autodesk" | "tu-ve" | "tu-chup",
//         from: trang gốc (bắt buộc khi by là "autodesk")
//   vids: [{t, url, ch}]  t: tiêu đề tiếng Việt, ch: kênh hoặc nơi đăng
// Ảnh có by "autodesk" lấy từ Autodesk Revit Help, giấy phép CC BY-NC-SA 3.0: luôn ghi nguồn và link trang gốc.
window.RRL_GUIDE = (() => {
const G={
0:{tips:[
 ["loi","Đặt đơn vị trong file dự án rồi quên lưu thành template thì mỗi dự án mới lại phải đặt lại. Lưu bằng File › Save As › Template (.rte), rồi chỉ đường dẫn tới file đó ở Options › File Locations."],
 ["meo","Số bản sao lưu không nằm ở Options › General mà ở hộp Save As › Options (Maximum backups). Options › General chỉ có nhắc lưu (Save reminder interval)."],
 ["meo","Phím tắt: View › User Interface › Keyboard Shortcuts (gõ KS). Bấm Export để ra file XML; sang máy khác chỉ cần Import."],
 ["kt","Mở một dự án mới từ template của bạn: Project Units (UN) phải là mm và m², khung tên A1, A3 đã có sẵn khi tạo sheet."]],figs:[
 {src:"img/t00/title-block.webp",w:608,h:466,alt:"Khung tên (title block) trên tờ bản vẽ A101, ô thông tin nằm dọc mép phải",cap:"Nhìn cột thông tin bên phải: tên công ty, tên dự án, bảng sửa đổi và số tờ A101 đều nằm trong khung tên.",by:"autodesk",from:"https://help.autodesk.com/view/RVT/2027/ENU/?guid=GUID-BF1569A8-9FC7-4005-928F-86A9B3B87562"}],vids:[
 {t:"Tạo khung tên (title block) có tham số",url:"https://www.youtube.com/watch?v=tOTQSrvFDks",ch:"Balkan Architect"},
 {t:"Gán phím tắt trong Revit",url:"https://www.youtube.com/watch?v=nxhsgw5TtmU",ch:"BFID Studio"}]},
1:{tips:[
 ["loi","Sửa trong Edit Type khi chỉ muốn đổi một đối tượng: mọi instance cùng type đổi theo. Muốn đổi riêng thì bấm Duplicate tạo type mới trước."],
 ["meo","Lỡ tắt Project Browser hay Properties: View › User Interface rồi tích lại. Properties bật tắt nhanh bằng PP hoặc Ctrl+1."],
 ["meo","Align (AL): bấm cạnh đích trước, rồi mới bấm cạnh cần dời. Bấm ổ khóa hiện ra để hai cạnh luôn đi cùng nhau."],
 ["kt","Tự trả lời không cần nhìn: vì sao tường là System family (không có file .rfa) còn cửa là Loadable family (.rfa)."]],figs:[
 {src:"img/t01/category-family-type.svg",w:800,h:440,alt:"Sơ đồ cây: Category Doors, Family cửa đi 1 cánh, hai Type 800×2200 và 900×2200, năm Instance D01 tới D05",cap:"Đổi Type thì mọi Instance của Type đó đổi theo; đổi Instance chỉ đổi cái đang chọn.",by:"tu-ve"},
 {src:"img/t01/giao-dien.webp",w:1200,h:988,alt:"Giao diện Revit có đánh số: Ribbon, thanh truy cập nhanh, Properties, Project Browser, vùng vẽ 3D, View Control Bar",cap:"Dò theo các số màu hồng để gọi tên Ribbon ở trên, Properties và Project Browser bên trái, View Control Bar ở đáy vùng vẽ.",by:"autodesk",from:"https://help.autodesk.com/view/RVT/2027/ENU/?guid=GUID-7793667D-5657-4382-9BEC-F7CB6AC8F53E"},
 {src:"img/t01/properties.webp",w:425,h:530,alt:"Bảng Properties của một bức tường: Type Selector, bộ lọc Walls (1), nút Edit Type và các tham số",cap:"Ô trên cùng là Family (Basic Wall) và Type đang dùng; các dòng bên dưới là tham số Instance của riêng bức tường được chọn.",by:"autodesk",from:"https://help.autodesk.com/view/RVT/2027/ENU/?guid=GUID-A764EA7A-FE26-469B-857C-F3A70812FC34"}],vids:[
 {t:"Tham quan giao diện Revit (Autodesk)",url:"https://www.youtube.com/watch?v=BRR4row0BsU",ch:"Autodesk Building Solutions"},
 {t:"Family trong Revit: kỹ năng cơ bản (Autodesk)",url:"https://www.youtube.com/watch?v=CgBzkFLK5pA",ch:"Autodesk Building Solutions"}]},
2:{tips:[
 ["loi","Tạo level bằng Copy hoặc Array trên mặt đứng thì level đó chưa có mặt bằng (đầu level màu đen). Tạo mặt bằng ở View › Plan Views › Floor Plan."],
 ["loi","Mặt bằng không thấy đồ vật: kiểm tra View Range (Cut Plane, View Depth) trước, rồi mới tới Visibility/Graphics (VV)."],
 ["meo","Gán lưới trục vào một Scope Box để trục ở mọi tầng dài bằng nhau, chỉnh một lần là đổi hết."],
 ["kt","Level và trục đã Pin (PN), tên L01…LR, LT đúng, cao độ khớp bảng cốt FFL."]],figs:[
 {src:"img/t02/cot-ffl-sfl.svg",w:800,h:380,alt:"Mặt cắt sàn tầng 2: lớp gạch lát và vữa 50 mm trên sàn bê tông; FFL +3.600 ở mặt hoàn thiện, SFL +3.550 ở mặt kết cấu",cap:"Level đặt theo FFL; mặt sàn kết cấu SFL thấp hơn 50–70 mm.",by:"tu-ve"},
 {src:"img/t02/view-range.webp",w:620,h:498,alt:"Mặt cắt minh họa View Range: các mặt Top, Cut Plane, Bottom và View Depth đánh số",cap:"Mặt phẳng số 2 là Cut Plane: thứ gì bị nó cắt sẽ hiện nét cắt trên mặt bằng, vùng số 6 là View Depth nhìn xuống thêm.",by:"autodesk",from:"https://help.autodesk.com/view/RVT/2027/ENU/?guid=GUID-58711292-AB78-4C8F-BAA1-0855DDB518BF"},
 {src:"img/t02/visibility-graphics.webp",w:517,h:254,alt:"Hộp thoại Visibility/Graphic Overrides với tab Model Categories và cột Projection/Surface",cap:"Ô tích ở cột Visibility bật tắt cả một Category trong view này; nút Override ở cột Lines, Patterns đổi nét và màu.",by:"autodesk",from:"https://help.autodesk.com/view/RVT/2027/ENU/?guid=GUID-997DA39A-EC39-41BF-ACAC-975087E986E7"}],vids:[
 {t:"Cách dùng View Range",url:"https://www.youtube.com/watch?v=1Sfz7GEIszI",ch:"BIM Pure"},
 {t:"Level trong Revit: kỹ năng cơ bản (Autodesk)",url:"https://www.youtube.com/watch?v=PVO35HKWIOg",ch:"Autodesk Building Solutions"}]},
3:{tips:[
 ["loi","Dùng Import CAD thay vì Link CAD: file Revit nặng lên và không cập nhật khi DWG đổi. Dùng Insert › Link CAD."],
 ["loi","DWG không ghi đơn vị mà để Import units là Auto-Detect thì có thể lệch tỉ lệ 1000 lần. Chọn rõ millimeter."],
 ["meo","Mặt bằng nền thì tích Current view only, để nét CAD không hiện ở 3D và các view khác."],
 ["kt","File CAD đã Pin, nằm đúng giao trục A-1 với Project Base Point, cốt ±0.000 đúng."]],figs:[
 {src:"img/t03/base-survey-point.webp",w:600,h:310,alt:"Mặt bằng khu đất có Project Base Point (vòng tròn chữ X) ở góc nhà và Survey Point (tam giác) ở góc ranh đất",cap:"Phân biệt hai ký hiệu: vòng tròn có dấu X là Project Base Point gắn với công trình, tam giác là Survey Point gắn với mốc trắc đạc.",by:"autodesk",from:"https://help.autodesk.com/view/RVT/2027/ENU/?guid=GUID-68611F67-ED48-4659-9C3B-59C5024CE5F2"},
 {src:"img/t03/shared-coordinates.webp",w:519,h:200,alt:"Sơ đồ file DWG trắc đạc và hai file RVT dùng chung một hệ tọa độ",cap:"Theo mũi tên số 1 rồi số 2: tọa độ lấy từ file DWG trắc đạc được chia sẻ sang các file Revit để chúng nằm đúng vị trí với nhau.",by:"autodesk",from:"https://help.autodesk.com/view/RVT/2027/ENU/?guid=GUID-B82147D6-7EAB-48AB-B0C3-3B160E2DCD17"}],vids:[
 {t:"Link file DWG theo Shared Coordinates",url:"https://www.youtube.com/watch?v=2KI5tgcudMk",ch:"RV Boost"},
 {t:"5 mẹo khi đưa file DWG vào Revit",url:"https://www.youtube.com/watch?v=5YDbi1Zn2RE",ch:"Balkan Architect"}]},
4:{tips:[
 ["loi","Chọn sai Location Line: lưới trục đi qua tim lõi mà tường vẽ theo mép hoàn thiện thì lệch. Chọn Location Line trước khi vẽ, thường là Core Centerline."],
 ["loi","Top Constraint để Unconnected với chiều cao cố định: đổi cao độ tầng thì tường không chạy theo. Đặt Up to level."],
 ["meo","Vẽ tường bao theo chiều kim đồng hồ để mặt ngoài quay ra ngoài. Lật lại bằng phím Space hoặc mũi tên lật khi chọn tường."],
 ["kt","Trong Edit Structure, lớp kết cấu nằm giữa hai dòng Core Boundary; tên type đúng mã BEP."]],figs:[
 {src:"img/t04/edit-assembly.webp",w:678,h:187,alt:"Bảng Layers trong hộp thoại Edit Assembly của tường nhiều lớp: Function, Material, Thickness, Core Boundary",cap:"Hai dòng Core Boundary kẹp lớp kết cấu ở giữa; các lớp Finish nằm ngoài lõi, phía trên là mặt ngoài, phía dưới là mặt trong.",by:"autodesk",from:"https://help.autodesk.com/view/RVT/2027/ENU/?guid=GUID-7657DF90-6AE2-4543-BFDA-7735A8424B1C"},
 {src:"img/t04/location-line.webp",w:485,h:183,alt:"Hai đoạn tường nhiều lớp đặt lệch nhau theo một đường định vị nét đứt màu xanh",cap:"Đường nét đứt là Location Line: đổi lựa chọn này sẽ quyết định mặt nào của tường bám vào nét bạn vẽ.",by:"autodesk",from:"https://help.autodesk.com/view/RVT/2027/ENU/?guid=GUID-F26DB6DA-A0EC-424D-B656-3BDF47607F4F"}],vids:[
 {t:"Lớp tường và tường xếp chồng",url:"https://www.youtube.com/watch?v=A0sPxgTpcOw",ch:"Balkan Architect"},
 {t:"Đường định vị tường (Location Line)",url:"https://www.youtube.com/watch?v=ocRI8wKud_o",ch:"Revit Man"}]},
5:{tips:[
 ["meo","Hạ cốt WC, logia: vẽ sàn riêng cho khu đó, đặt Height Offset From Level âm, ví dụ -50."],
 ["meo","Tạo dốc bằng Shape Editing (Add Point, đặt cao độ). Muốn lớp kết cấu phẳng, chỉ lớp hoàn thiện dốc thì tích Variable cho lớp đó trong Edit Structure."],
 ["loi","Revit hỏi có gắn tường vào đáy sàn (attach) không: đọc kỹ rồi mới chọn, bấm bừa dễ làm tường tầng dưới cao sai."],
 ["kt","Mái by Footprint: bỏ tích Defines Slope ở các cạnh không dốc; sàn sân thượng có dốc về phễu thu."]],figs:[
 {src:"img/t05/shape-editing.webp",w:450,h:200,alt:"Sàn tròn đang sửa hình dạng: các điểm và đường chia màu xanh lá, xanh dương trên mặt sàn",cap:"Các ô vuông xanh lá là điểm có thể nâng hạ; đường xanh dương nối vào điểm giữa tạo độ dốc thoát nước cho sàn.",by:"autodesk",from:"https://help.autodesk.com/view/RVT/2027/ENU/?guid=GUID-296F9E46-85F9-4E15-9EF2-39411FA44CA3"},
 {src:"img/t05/roof-footprint.webp",w:460,h:380,alt:"Mặt bằng đang phác thảo mái bằng Roof by Footprint, đường biên màu hồng chạy theo tường",cap:"Đường biên hồng là phác thảo mái chạy theo mép tường; đây là bước trước khi bấm Finish để tạo mái.",by:"autodesk",from:"https://help.autodesk.com/view/RVT/2027/ENU/?guid=GUID-5924644F-C73E-4B76-897D-B181EE9F1B16"}],vids:[
 {t:"Cách tạo sàn trong Revit",url:"https://www.youtube.com/watch?v=1kHo68MAk-o",ch:"CAD in black"},
 {t:"Hướng dẫn tạo mái",url:"https://www.youtube.com/watch?v=v5BJDTDz6Cg",ch:"Smarter Architect"}]},
6:{tips:[
 ["loi","Cửa mở sai chiều: bấm mũi tên lật khi chọn cửa, hoặc nhấn Space ngay lúc đặt."],
 ["loi","Vách kính (Curtain Wall) vẽ trong tường mà tường không bị khoét: bật Automatically Embed trong Type Properties."],
 ["meo","Bật Tag on Placement khi đặt cửa để có tag ngay, đỡ phải tag lại sau."],
 ["kt","Sill Height cửa sổ và kích thước ô kính đúng bản vẽ; tên type cửa theo mã DA, DW, DS."]],figs:[
 {src:"img/t06/curtain-wall.webp",w:553,h:547,alt:"Vách kính tách thành bốn phần đánh số: khung tường, lưới Curtain Grid, đố Mullion và tấm kính Panel",cap:"Đọc theo số 1 đến 4: tường vách kính, lưới chia ô (nét đứt xanh), đố kính đặt trên lưới, rồi tấm kính lấp vào ô.",by:"autodesk",from:"https://help.autodesk.com/view/RVT/2027/ENU/?guid=GUID-43DA0959-A541-459F-8370-C5149433FFB4"},
 {src:"img/t06/place-doors.webp",w:460,h:300,alt:"Mặt bằng sau khi đặt cửa đi vào các bức tường trong và ngoài",cap:"Tìm các ký hiệu cánh cửa trên tường: cửa luôn được gắn vào tường chủ, chiều mở có thể lật bằng phím cách.",by:"autodesk",from:"https://help.autodesk.com/view/RVT/2027/ENU/?guid=GUID-6CA4C036-034D-4410-A3AB-5CBC492C3A83"}],vids:[
 {t:"Tất cả về vách kính (Curtain Wall)",url:"https://www.youtube.com/watch?v=jmbgGrH116I",ch:"Balkan Architect"},
 {t:"Đặt cửa sổ và cửa đi",url:"https://www.youtube.com/watch?v=QTDY7F3YPKg",ch:"Rhys Davies Training (Revit and Building Design)"}]},
7:{tips:[
 ["loi","Thang báo chưa đủ số bậc (risers): số bậc phải đủ cho chiều cao từ Base Level tới Top Level. Vẽ tiếp tới khi Revit báo 0 remaining."],
 ["meo","Các tầng cao bằng nhau thì dùng thang nhiều tầng: chọn thang › Select Levels, khỏi vẽ lại từng tầng."],
 ["meo","Shaft Opening cắt xuyên nhiều sàn một lần, hợp cho lỗ thang và giếng trời; Opening by Face chỉ cắt một đối tượng."],
 ["kt","Maximum Riser Height và Minimum Tread Depth trong Type Properties khớp quy chuẩn bạn áp dụng."]],figs:[
 {src:"img/t07/stair-component.webp",w:388,h:416,alt:"Mô hình 3D cầu thang hai vế có chiếu nghỉ, dựng bằng các thành phần vế thang và chiếu nghỉ",cap:"Nhìn cách cầu thang chia thành vế thang (run) và chiếu nghỉ (landing): đó là các thành phần của Stair by Component.",by:"autodesk",from:"https://help.autodesk.com/view/RVT/2027/ENU/?guid=GUID-D4861B15-29FF-49F8-B292-39AD62EBCDD3"},
 {src:"img/t07/railings.webp",w:550,h:286,alt:"Nhiều kiểu lan can 3D khác nhau: kính, thanh đứng, song sắt trang trí",cap:"So sánh các kiểu lan can: mỗi kiểu là một Type khác nhau về tay vịn, con tiện và tấm chắn.",by:"autodesk",from:"https://help.autodesk.com/view/RVT/2027/ENU/?guid=GUID-34DEB2F6-E66E-4801-8138-958DDB4D2A5A"}],vids:[
 {t:"Cầu thang và lan can nâng cao",url:"https://www.youtube.com/watch?v=23_PWL8MhUE",ch:"Balkan Architect"},
 {t:"Chỉnh lan can trong Revit 2024",url:"https://www.youtube.com/watch?v=x9DKuutJP7g",ch:"VERB Workshop"}]},
8:{tips:[
 ["loi","Phòng báo Not Enclosed: phòng chưa kín. Chỗ không có tường thì vẽ Room Separator."],
 ["meo","Lan can, tường lửng muốn không chia phòng thì bỏ tích Room Bounding của nó."],
 ["meo","Automatic Ceiling chỉ chạy khi bấm vào vùng kín; không kín thì dùng Sketch Ceiling."],
 ["kt","Manage › Review Warnings không còn cảnh báo chồng lấn (tường chồng tường, Room Separator chồng tường)."]],figs:[
 {src:"img/t08/rooms.webp",w:704,h:458,alt:"Mặt bằng căn hộ đã đặt Room: mỗi phòng tô xanh nhạt, có dấu chéo đỏ và nhãn tên",cap:"Mỗi vùng xanh có dấu chéo đỏ là một Room; ranh giới của nó tự bám theo tường bao quanh.",by:"autodesk",from:"https://help.autodesk.com/view/RVT/2027/ENU/?guid=GUID-DD74A51D-A0B0-4461-A4BA-0F9CCC191CDB"},
 {src:"img/t08/room-separation.webp",w:460,h:606,alt:"Mặt bằng tô màu theo phòng, có đường Room Separator nét đứt màu hồng chia các vùng không có tường",cap:"Tìm các nét đứt màu hồng: đó là Room Separator chia một không gian mở thành nhiều Room riêng.",by:"autodesk",from:"https://help.autodesk.com/view/RVT/2027/ENU/?guid=GUID-6B8BDC71-D0A4-4ABA-8561-34F7AD6BAB55"}],vids:[
 {t:"Room trong Revit",url:"https://www.youtube.com/watch?v=JsdnSeeFqxw",ch:"Balkan Architect"},
 {t:"Tạo trần tự động và trần phác thảo",url:"https://www.youtube.com/watch?v=kxgK92vwG4s",ch:"WisTech Open | Open RN"}]}
};
return G;
})();
