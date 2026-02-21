import { GoogleGenAI, Type } from "@google/genai";
import { SKKNInputData } from "../types";

// Hướng dẫn hệ thống nhấn mạnh vào sự nhất quán và chuyên sâu
const SYSTEM_INSTRUCTION = `Bạn là Chuyên gia Tư vấn Giáo dục cao cấp, chuyên hỗ trợ viết Sáng kiến (SKKN) chất lượng cao.

NGUYÊN TẮC CỐT LÕI - TÍNH XUYÊN SUỐT:
1. **Bám sát đề tài:** Mọi nội dung (Lý luận, Thực trạng, Giải pháp, Minh họa) phải xoay quanh Tên đề tài và Chủ đề trọng tâm. Tuyệt đối không viết lan man sang lĩnh vực khác.
2. **Logic chặt chẽ:** Giải pháp đưa ra phải giải quyết được Vấn đề thực trạng và phù hợp với Lý do chọn đề tài.
3. **Định dạng:** 
   - Sử dụng Heading 1 (#) cho phần lớn để ngắt trang.
   - Không lời dẫn (Chào hỏi, kết thúc).
   - Trong bảng dùng <br> để xuống dòng.
4. **Ngôn ngữ:** Tiếng Việt học thuật, trang trọng. Không dùng tiếng Anh (Slide -> Trang chiếu).`;

const getAIClient = () => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing.");
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Helper: Tạo khối ngữ cảnh để nhắc AI nhớ nhiệm vụ xuyên suốt
const getContextBlock = (data: SKKNInputData) => {
  return `
  --- NGỮ CẢNH BẮT BUỘC (TUÂN THỦ XUYÊN SUỐT) ---
  - Tên sáng kiến: "${data.ten_skkn}"
  - Môn học/Lĩnh vực: ${data.mon_hoc}
  - Lớp/Đối tượng: ${data.lop}
  - Chủ đề trọng tâm: ${data.chu_de}
  - Vấn đề cần giải quyết: ${data.van_de_chinh}
  - Điểm mới/Sáng tạo: "${data.diem_moi}"
  - Phạm vi áp dụng: "${data.pham_vi_ap_dung}"
  --------------------------------------------------
  `;
};

export const suggestNames = async (data: SKKNInputData): Promise<string[]> => {
  const ai = getAIClient();
  const prompt = `
  ${getContextBlock(data)}
  Yêu cầu: Gợi ý 4 tên đề tài Sáng kiến hay, mang tính thực tiễn, thể hiện rõ biện pháp tác động và kết quả mong đợi.
  Tên đề tài phải bắt đầu bằng các từ khóa hành động như: "Một số biện pháp...", "Giải pháp...", "Kinh nghiệm...", "Vận dụng...".
  Chỉ trả về 4 dòng tên đề tài.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    const text = response.text || "";
    return text.split('\n').filter(line => line.trim().length > 0).map(line => line.replace(/^[-*•\d\.]+\s*/, '').trim());
  } catch (error) {
    return [];
  }
};

export const suggestContent = async (data: SKKNInputData): Promise<Partial<SKKNInputData>> => {
  const ai = getAIClient();
  const prompt = `
  ${getContextBlock(data)}
  Yêu cầu: Gợi ý nội dung cốt lõi để xây dựng đề cương.
  Trả về JSON: {mo_ta_thuc_trang, cac_giai_phap (mảng 3-4 giải pháp cụ thể, sát đề tài), ket_qua_mong_doi, diem_moi}.
  `;
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });
    return JSON.parse(response.text || "{}");
  } catch (error) {
    return {};
  }
};

const THINKING_CONFIG = {
  thinkingConfig: { thinkingBudget: 10240 } 
};

// 1. Phần Mở đầu & Lý luận
const generatePart1_Theory = async (ai: GoogleGenAI, data: SKKNInputData): Promise<string> => {
  const prompt = `
  ${getContextBlock(data)}
  NHIỆM VỤ: Viết PHẦN I (Mở đầu) và PHẦN II.1 (Cơ sở lý luận).
  
  YÊU CẦU NỘI DUNG:
  1. Lý do chọn đề tài: Phải phân tích sâu sắc mâu thuẫn giữa yêu cầu của Chương trình GDPT 2018 đối với môn ${data.mon_hoc} và thực tế vấn đề "${data.van_de_chinh}". Nhấn mạnh tính cấp thiết.
  2. Cơ sở lý luận: Chỉ trích dẫn các lý thuyết giáo dục liên quan trực tiếp đến chủ đề "${data.chu_de}" và môn "${data.mon_hoc}". KHÔNG viết lý luận chung chung vô thưởng vô phạt.
  
  CẤU TRÚC (Dùng Heading #):
  # PHẦN I: ĐẶT VẤN ĐỀ
  1. Lý do chọn đề tài
  2. Mục đích nghiên cứu
  3. Đối tượng và phạm vi nghiên cứu
  4. Phương pháp nghiên cứu

  # PHẦN II: NỘI DUNG NGHIÊN CỨU
  ## 1. Cơ sở lý luận của vấn đề
  `;
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: { systemInstruction: SYSTEM_INSTRUCTION, ...THINKING_CONFIG }
  });
  return response.text || "";
};

// 2. Phần Thực trạng
const generatePart2_Reality = async (ai: GoogleGenAI, data: SKKNInputData): Promise<string> => {
  const prompt = `
  ${getContextBlock(data)}
  NHIỆM VỤ: Viết PHẦN II.2 (Thực trạng vấn đề).
  
  YÊU CẦU NỘI DUNG:
  - Phân tích thực trạng tại ${data.don_vi_cong_tac}.
  - Số liệu khảo sát phải logic với vấn đề "${data.van_de_chinh}". Ví dụ: Nếu đề tài là "Hứng thú học tập" thì bảng số liệu phải là mức độ hứng thú, không phải là điểm số học lực.
  - Chỉ ra nguyên nhân chủ quan và khách quan dẫn đến việc cần thực hiện Sáng kiến này.

  CẤU TRÚC:
  ## 2. Thực trạng vấn đề
  a) Đặc điểm tình hình
  b) Khảo sát thực trạng (Kẻ bảng số liệu minh chứng đầu năm. Dùng thẻ <br> trong bảng).
  c) Đánh giá chung và Nguyên nhân
  `;
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: { systemInstruction: SYSTEM_INSTRUCTION, ...THINKING_CONFIG }
  });
  return response.text || "";
};

// 3. Giải pháp chi tiết
const generateSolutionDetail = async (ai: GoogleGenAI, data: SKKNInputData, solutionName: string, index: number): Promise<string> => {
  const prompt = `
  ${getContextBlock(data)}
  NHIỆM VỤ: Viết chi tiết Biện pháp số ${index + 1}: "${solutionName}".
  
  YÊU CẦU QUAN TRỌNG (TRÁNH LẠC ĐỀ):
  - Biện pháp này phải phục vụ trực tiếp cho việc giải quyết vấn đề: "${data.van_de_chinh}".
  - Nội dung phải đặc thù cho môn "${data.mon_hoc}". Không lấy ví dụ của môn khác.
  - Phải mô tả quy trình thực hiện từng bước (Step-by-step) mà giáo viên đã làm.
  - Phải có ví dụ minh họa cụ thể (Tên bài học, hoạt động, câu hỏi...) lấy từ chương trình ${data.lop}.
  
  CẤU TRÚC:
  ## 3.${index + 1}. Biện pháp ${index + 1}: ${solutionName}
  a) Mục đích của biện pháp
  b) Nội dung và cách thức thực hiện (Mô tả kỹ, chi tiết)
  c) Ví dụ minh họa (Rất quan trọng: Nêu rõ áp dụng vào bài nào, chương nào)
  d) Kết quả đạt được của biện pháp này
  `;
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: { systemInstruction: SYSTEM_INSTRUCTION, ...THINKING_CONFIG }
  });
  return response.text || "";
};

// 4. Kết quả & Kết luận
const generatePart3_Conclusion = async (ai: GoogleGenAI, data: SKKNInputData): Promise<string> => {
  const prompt = `
  ${getContextBlock(data)}
  NHIỆM VỤ: Viết phần Hiệu quả và Kết luận.
  
  YÊU CẦU:
  - Số liệu so sánh phải cho thấy sự tiến bộ rõ rệt sau khi áp dụng các biện pháp trên.
  - Kết luận phải khẳng định lại giá trị của đề tài đối với môn ${data.mon_hoc}.
  
  CẤU TRÚC:
  ## 4. Hiệu quả của sáng kiến
  (Bảng so sánh đối chứng số liệu trước và sau áp dụng).
  
  # PHẦN III: KẾT LUẬN VÀ KIẾN NGHỊ
  1. Kết luận
  2. Bài học kinh nghiệm
  3. Kiến nghị
  `;
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: { systemInstruction: SYSTEM_INSTRUCTION, ...THINKING_CONFIG }
  });
  return response.text || "";
};

// 5. Tài liệu tham khảo
const generateReferences = async (ai: GoogleGenAI, data: SKKNInputData): Promise<string> => {
  const prompt = `
  ${getContextBlock(data)}
  NHIỆM VỤ: Soạn Danh mục Tài liệu tham khảo.
  YÊU CẦU: Liệt kê các văn bản chỉ đạo, sách giáo khoa ${data.mon_hoc} ${data.lop}, các tài liệu chuyên môn liên quan đến chủ đề "${data.chu_de}".
  
  CẤU TRÚC:
  # TÀI LIỆU THAM KHẢO
  `;
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: { systemInstruction: SYSTEM_INSTRUCTION, ...THINKING_CONFIG }
  });
  return response.text || "";
};

// 6. Phụ lục
const generatePart4_Appendix = async (ai: GoogleGenAI, data: SKKNInputData): Promise<string> => {
  const solutionsSummary = data.cac_giai_phap.map((s, i) => `Biện pháp ${i+1}: ${s}`).join('; ');

  const prompt = `
  ${getContextBlock(data)}
  NHIỆM VỤ: Soạn PHỤ LỤC (Giáo án minh họa).
  
  YÊU CẦU KHẮT KHE VỀ TÍNH LIÊN KẾT (TRÁNH LẠC ĐỀ):
  1. Chọn 01 bài học cụ thể trong Sách giáo khoa ${data.mon_hoc} ${data.lop} để soạn Kế hoạch bài dạy (Giáo án).
  2. Giáo án này phải là MINH CHỨNG thực tế cho việc áp dụng các biện pháp: "${solutionsSummary}".
  3. Trong tiến trình dạy học, phải CHÚ THÍCH rõ: [Áp dụng Biện pháp X tại đây].
  4. Nếu đề tài về Công nghệ thông tin -> Phải mô tả rõ dùng phần mềm gì, link đâu.
  5. Nếu đề tài về Trò chơi -> Phải mô tả luật chơi cụ thể.
  
  CẤU TRÚC:
  # PHỤ LỤC
  **Phụ lục 1: Kế hoạch bài dạy minh họa**
  - Tên bài dạy: ...
  - Mục tiêu: ...
  - Tiến trình dạy học (Kẻ bảng, dùng <br> xuống dòng).
  
  **Phụ lục 2: Phiếu học tập / Công cụ khảo sát**
  `;
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: { systemInstruction: SYSTEM_INSTRUCTION, ...THINKING_CONFIG }
  });
  return response.text || "";
};

export const generateSKKN = async (data: SKKNInputData, onProgress?: (msg: string) => void): Promise<string> => {
  const ai = getAIClient();
  try {
    if (onProgress) onProgress("Đang viết Phần I: Đặt vấn đề...");
    const part1 = await generatePart1_Theory(ai, data);

    if (onProgress) onProgress("Đang phân tích Thực trạng...");
    const part2_Reality = await generatePart2_Reality(ai, data);

    let part2_Solutions = "## 3. Các biện pháp đã tiến hành\n\n";
    for (let i = 0; i < data.cac_giai_phap.length; i++) {
      const gp = data.cac_giai_phap[i];
      if (gp.trim()) {
        if (onProgress) onProgress(`Đang viết Biện pháp ${i + 1}...`);
        const solContent = await generateSolutionDetail(ai, data, gp, i);
        part2_Solutions += `${solContent}\n\n`;
        await delay(2000);
      }
    }

    if (onProgress) onProgress("Đang viết Kết luận...");
    const part3 = await generatePart3_Conclusion(ai, data);

    if (onProgress) onProgress("Đang tổng hợp Tài liệu tham khảo...");
    const refs = await generateReferences(ai, data);

    if (onProgress) onProgress("Đang biên soạn Phụ lục (Giáo án minh họa)...");
    const appendix = await generatePart4_Appendix(ai, data);

    return `${part1}\n\n${part2_Reality}\n\n${part2_Solutions}\n\n${part3}\n\n${refs}\n\n${appendix}`;
  } catch (error) {
    throw error;
  }
};
