"""
检查预设文件中 prompts 和 prompt_order 的顺序是否一致
"""
import json
from pathlib import Path

print("=" * 80)
print("检查预设文件中的顺序一致性")
print("=" * 80)

preset_files = list(Path("data/preset").glob("*.json"))

for preset_file in preset_files:
    print(f"\n{'='*80}")
    print(f"文件: {preset_file.name}")
    print("-" * 80)
    
    try:
        with open(preset_file, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        # 检查是否有 prompts 和 prompt_order
        if 'prompts' not in data or 'prompt_order' not in data:
            print("⚠️  缺少 prompts 或 prompt_order 字段")
            continue
        
        prompts = data.get('prompts', [])
        prompt_order = data.get('prompt_order', [{}])[0].get('order', [])
        
        print(f"prompts 数量: {len(prompts)}")
        print(f"prompt_order 数量: {len(prompt_order)}")
        
        if len(prompts) == 0 or len(prompt_order) == 0:
            print("⚠️  prompts 或 prompt_order 为空")
            continue
        
        # 提取 identifiers
        prompts_identifiers = [p['identifier'] for p in prompts]
        order_identifiers = [item['identifier'] for item in prompt_order]
        
        print(f"\nprompts 顺序:")
        for i, identifier in enumerate(prompts_identifiers):
            print(f"  {i+1}. {identifier}")
        
        print(f"\nprompt_order 顺序:")
        for i, identifier in enumerate(order_identifiers):
            print(f"  {i+1}. {identifier}")
        
        # 比较顺序
        if prompts_identifiers == order_identifiers:
            print("\n✅ 顺序一致")
        else:
            print("\n❌ 顺序不一致！")
            print(f"   prompts:      {prompts_identifiers}")
            print(f"   prompt_order: {order_identifiers}")
            
            # 找出差异
            missing_in_order = set(prompts_identifiers) - set(order_identifiers)
            missing_in_prompts = set(order_identifiers) - set(prompts_identifiers)
            
            if missing_in_order:
                print(f"   ⚠️  prompt_order 中缺少: {missing_in_order}")
            if missing_in_prompts:
                print(f"   ⚠️  prompts 中缺少: {missing_in_prompts}")
                
    except Exception as e:
        print(f"❌ 读取失败: {e}")

print("\n" + "=" * 80)
