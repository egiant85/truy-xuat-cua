// Đọc chữ trên ảnh phiếu cân, biên bản, nhãn thùng bằng Claude, điền sẵn ô của khâu.
// Cần ANTHROPIC_API_KEY. Người dùng luôn phải xem lại và bấm Xác nhận: AI chỉ điền gợi ý.
import fs from 'node:fs';
import Anthropic from '@anthropic-ai/sdk';
import { betaJSONSchemaOutputFormat } from '@anthropic-ai/sdk/helpers/beta/json-schema';
import { config } from './config.js';
import { STAGE } from './stages.js';

let client = null;
const getClient = () => (client ||= new Anthropic());

export async function readPhoto({ file, mime, role, type }) {
  if (!config.ocrEnabled) return { ok: false, reason: 'off' };
  const st = STAGE[role];
  const ev = st?.evs.find((e) => e.name === type) || st?.evs[0];
  if (!ev) return { ok: false, reason: 'role' };
  const fields = ev.f.filter((f) => !f.priv || f.k === 'gia');
  const props = Object.fromEntries(fields.map((f) => [f.k, { type: 'string', description: f.label }]));
  props.maLo = { type: 'string', description: 'Mã lô hoặc mã thùng nếu thấy trên ảnh' };
  props.ngay = { type: 'string', description: 'Ngày ghi trên chứng từ, dạng YYYY-MM-DD, nếu thấy' };
  const schema = { type: 'object', properties: props, required: Object.keys(props), additionalProperties: false };
  const data = fs.readFileSync(file).toString('base64');
  const prompt = `Ảnh là chứng từ, phiếu cân, biên bản hoặc nhãn thùng trong chuỗi cung ứng cua sống ở Việt Nam, khâu "${st.name}", việc "${ev.name}".
Đọc ảnh và điền các ô theo đúng chữ, số trên ảnh.
Quy tắc:
- Chỉ lấy thông tin nhìn thấy trên ảnh, không suy đoán. Không thấy thì để chuỗi rỗng.
- Số dùng dấu chấm thập phân, không có dấu phân cách hàng nghìn, không kèm đơn vị.
- Nếu phiếu có nhiều dòng cân, ô khối lượng là tổng các dòng nếu phiếu có ghi tổng; nếu không có tổng thì để rỗng.
- Không ghi họ tên, số căn cước, số điện thoại của người dân vào bất kỳ ô nào; chỉ ghi mã hộ nếu có.
- Trả lời bằng tiếng Việt, không dùng chữ Hán; chữ nước ngoài trên ảnh thì dịch sang tiếng Việt.`;
  try {
    const res = await getClient().beta.messages.parse({
      model: config.ocrModel,
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low', format: betaJSONSchemaOutputFormat(schema) },
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mime, data } },
          { type: 'text', text: prompt },
        ],
      }],
    });
    if (res.stop_reason === 'refusal') return { ok: false, reason: 'refusal' };
    const out = res.parsed_output;
    if (!out || typeof out !== 'object') return { ok: false, reason: 'empty' };
    const values = {};
    for (const f of fields) {
      const v = out[f.k];
      if (v != null && String(v).trim() !== '') values[f.k] = String(v).trim().slice(0, 200);
    }
    return { ok: true, values, maLo: out.maLo ? String(out.maLo).trim().toUpperCase() : '', ngay: out.ngay || '' };
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return { ok: false, reason: 'auth' };
    if (e instanceof Anthropic.RateLimitError) return { ok: false, reason: 'busy' };
    if (e instanceof Anthropic.APIError) return { ok: false, reason: 'api', status: e.status };
    return { ok: false, reason: 'error' };
  }
}
