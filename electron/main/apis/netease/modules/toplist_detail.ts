/**
 * NCM 排行榜列表（含各榜单前三首预览，无需登录）
 *
 * 响应：`{ code, list: [...] }`
 */

import { createOption } from "../core/option";
import type { NeteaseModule } from "../core/types";

const toplistDetail: NeteaseModule = (query, request) => {
  return request("/api/toplist/detail", {}, createOption(query, "weapi"));
};

export default toplistDetail;
