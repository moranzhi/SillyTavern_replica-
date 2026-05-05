"""
测试后端保存预设时的顺序修复
"""
import json
from pathlib import Path
import sys
sys.path.insert(0, 'backend')

from services.preset_service import PresetService

print("=" * 80)
print("测试后端预设保存顺序修复")
print("=" * 80)

# 读取 Default.json
preset_file = Path("data/preset/Default.json")
print(f"\n[1] 读取原始文件: {preset_file}")

with open(preset_file, 'r', encoding='utf-8') as f:
    original_data = json.load(f)

prompts_identifiers_before = [p['identifier'] for p in original_data.get('prompts', [])]
order_identifiers_before = [item['identifier'] for item in original_data.get('prompt_order', [{}])[0].get('order', [])]

print(f"\n保存前 prompts 顺序:")
for i, identifier in enumerate(prompts_identifiers_before):
    print(f"  {i+1}. {identifier}")

print(f"\n保存前 prompt_order 顺序:")
for i, identifier in enumerate(order_identifiers_before):
    print(f"  {i+1}. {identifier}")

if prompts_identifiers_before == order_identifiers_before:
    print("\n✅ 保存前顺序一致")
else:
    print("\n❌ 保存前顺序不一致")

# 使用 PresetService 重新保存
print("\n[2] 使用 PresetService 重新保存...")
try:
    # 先删除旧的（重命名为备份）
    backup_file = preset_file.with_suffix('.json.backup')
    preset_file.rename(backup_file)
    
    # 重新创建预设
    PresetService.create_preset("Default", original_data)
    
    print("✅ 重新保存成功")
except Exception as e:
    print(f"❌ 保存失败: {e}")
    # 恢复备份
    if backup_file.exists():
        backup_file.rename(preset_file)
    sys.exit(1)

# 读取重新保存的文件
print("\n[3] 读取重新保存的文件...")
with open(preset_file, 'r', encoding='utf-8') as f:
    saved_data = json.load(f)

prompts_identifiers_after = [p['identifier'] for p in saved_data.get('prompts', [])]
order_identifiers_after = [item['identifier'] for item in saved_data.get('prompt_order', [{}])[0].get('order', [])]

print(f"\n保存后 prompts 顺序:")
for i, identifier in enumerate(prompts_identifiers_after):
    print(f"  {i+1}. {identifier}")

print(f"\n保存后 prompt_order 顺序:")
for i, identifier in enumerate(order_identifiers_after):
    print(f"  {i+1}. {identifier}")

if prompts_identifiers_after == order_identifiers_after:
    print("\n✅ 保存后顺序一致！修复成功！")
else:
    print("\n❌ 保存后顺序仍然不一致")

# 对比前后
print("\n[4] 对比分析...")
print(f"保存前是否一致: {prompts_identifiers_before == order_identifiers_before}")
print(f"保存后是否一致: {prompts_identifiers_after == order_identifiers_after}")

if prompts_identifiers_before != order_identifiers_before and prompts_identifiers_after == order_identifiers_after:
    print("\n🎉 修复生效！顺序已从不一致变为一致！")
elif prompts_identifiers_before == order_identifiers_before:
    print("\n⚠️  保存前就已经一致，无法验证修复效果")
else:
    print("\n❌ 修复未生效")

# 清理备份
if backup_file.exists():
    backup_file.unlink()
    print(f"\n✅ 已清理备份文件")

print("\n" + "=" * 80)
