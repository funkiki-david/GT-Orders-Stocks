# GT Orders & Stocks ERP 质检清单

这份文档定义了项目后续每一轮推进时都要经过的 QC gate。

目标是确保每一步都同时满足：

- 轻量 ERP 的产品方向
- 清晰的业务逻辑
- 可维护的实现结构
- 对内部操作人员友好的界面

本项目采用单 Agent 工作流，因此 Codex 会顺序承担：

- 实施
- 自检
- 质检复核

## QC 流程

每一轮有意义的改动都应该经过这 7 个检查：

1. Goal Check
2. Spec Check
3. ERP Logic Check
4. UI/UX Check
5. Code Quality Check
6. Verification Check
7. Risk Check

任何一项明显不通过，都不应直接视为完成。

## 1. Goal Check

改动前先确认这一轮到底要解决什么问题。

要问的问题：

- 这轮改的是哪个模块？
- 这是 UI 改进、流程改进、数据结构改进，还是 bug 修复？
- 这轮会不会改变业务行为？
- 范围是否足够小，能够安全验证？

通过标准：

- 这一轮只有一个主要目标
- 目标是具体的
- 结果是可观察的

## 2. Spec Check

确认改动是在往正式 ERP 方向走，而不是随机堆后台功能。

要问的问题：

- 这轮是否符合当前产品 spec？
- 这轮是否让系统更像正式 ERP？
- 是否保持了页面职责和模块边界？
- 是否把不该属于本页面的流程塞了进来？

通过标准：

- 改动符合当前模块职责
- 改动强化了产品方向
- 没有把无关工作流混进页面

## 3. ERP Logic Check

检查这轮是否仍然符合正式 ERP 的逻辑。

### Inventory

要问的问题：

- `On Hand`、`Reserved`、`Available` 逻辑是否仍然正确？
- Reserved 是否仍然来自有效订单需求？
- 是否错误地把 Sales Order 当成发货扣减？

通过标准：

- 库存数字自洽
- 预留逻辑清晰可解释

### Customers

要问的问题：

- Customer 页面是否仍然是“账户页”，而不只是联系人页？
- 汇总值是否来自真实交易，而不是随意手改？

通过标准：

- Customer 仍然是账户主数据中心
- 汇总值仍然依赖订单或发票数据

### Sales Orders

要问的问题：

- Sales Order 是否仍然是销售主单？
- 状态是否明确且符合业务流程？
- 下一步动作是否清楚，例如更新状态、创建发货、创建发票？

通过标准：

- Sales Order 仍然是交易中心
- 状态与动作符合 ERP 逻辑

### Future Shipments and Invoices

要问的问题：

- 如果后续加入 Shipment 或 Invoice，是否被设计成关联单据，而不是隐藏字段？

通过标准：

- 关联单据设计被保留

## 4. UI/UX Check

检查页面是否真的更像一个可用的内部系统。

### General

要问的问题：

- 用户能否在 3 秒内理解页面层级？
- 用户能否快速看懂这个页面是做什么的？
- 用户能否快速识别当前选中记录？
- 用户能否看懂下一步该做什么？

通过标准：

- 模块标题清楚
- 摘要信息可见
- 搜索和动作区容易发现
- 主动作明确

### Lists

要问的问题：

- 列表是否便于快速扫描？
- 列表列数是否聚焦高频信息？
- 当前选中行是否明显？

通过标准：

- 列表可读
- 列表支持 search-first workflow
- 选中状态明确

### Detail Panels

要问的问题：

- 重要信息是否先于次要信息显示？
- 字段是否按业务含义分组？
- Notes 和历史是否退居次要位置？

通过标准：

- 摘要区先于原始字段
- 关联记录和主数据区分清楚
- 布局适合日常重复操作

### Bad Signs

如果出现下面这些现象，就应重新审视设计：

- 一页按钮过多
- 重要状态埋在正文里
- 列表和详情没有清晰分工
- 所有字段视觉权重都一样
- 装饰感强于操作清晰度

## 5. Code Quality Check

把改动当成代码来审查，而不只是看界面。

要问的问题：

- 是否出现不必要的重复逻辑？
- 命名是否清楚稳定？
- 模块是否承担了过多职责？
- 改完后是否比之前更容易维护？
- 是否在不该改变业务行为的地方引入了副作用？

通过标准：

- 没有明显应抽离却未抽离的重复逻辑
- 代码结构至少不比之前更乱
- 新抽象是有理由的

## 6. Verification Check

每一轮都应尽量执行可用验证，除非用户明确批准跳过。

标准验证顺序：

1. `npm run lint`
2. `npm run build`
3. 如果改了 UI，就做本地浏览器验证

未来如果项目补齐脚本，也应加入：

4. `typecheck`
5. `test`

通过标准：

- Lint 通过
- Build 通过
- 受影响页面完成视觉检查

## 7. Risk Check

结束前明确写出剩余风险。

要问的问题：

- 哪些部分这轮没有验证？
- 哪些边界情况仍然可能有问题？
- 这轮是否在改进系统，而不是过度扩张？
- 本地效果和未来 live 行为之间是否可能存在差异？

通过标准：

- 剩余风险被明确写出
- 没有隐藏假设

## 每轮固定汇报格式

从现在开始，每一轮实施都按下面格式总结：

### Objective

- 本轮目标是什么

### Changes Made

- 改了什么
- 影响了哪些页面、组件或模块

### QC Result

- Goal Check: pass/fail
- Spec Check: pass/fail
- ERP Logic Check: pass/fail
- UI/UX Check: pass/fail
- Code Quality Check: pass/fail
- Verification Check: pass/fail
- Risk Check: pass/fail

### Remaining Risks

- 还有哪些需要注意的点

### Next Recommendation

- 最合理的下一步是什么

## 当前项目方向提醒

当前 `GT Orders & Stocks` 的目标方向是：

- 前端结构参考 Odoo
- 业务单据流参考 ERPNext
- 复杂度控制参考 Dolibarr

实际含义是：

- 保持界面可操作、可扫描、可复用
- 保持 Sales Order 是交易主单
- 保持 Inventory、Customers、Orders、Shipments、Invoices 的职责分离
- 避免页面退化成泛用后台表单
