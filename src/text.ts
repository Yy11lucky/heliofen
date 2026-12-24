import type { Kind, Need, Sky } from './atlas.ts'
import type { Charm, Refusal } from './garden.ts'
import type { Icon } from './icons.ts'
export type Pair = [string, string]
export const names: Record<Kind, Pair> = {
  canal: ['水渠', 'Canal'],
  sunbud: ['向阳花', 'Sunbud'],
  wood: ['果林', 'Orchard'],
  morel: ['绒菇', 'Morels'],
  hive: ['蜂房', 'Apiary'],
  mill: ['风车', 'Mill'],
  lens: ['镜塔', 'Lens'],
  lodge: ['云舍', 'Lodge'],
  spring: ['泉眼', 'Spring'],
  field: ['草地', 'Meadow'],
  altar: ['信标', 'Beacon'],
  rock: ['山岩', 'Crag'],
}
export const detail: Record<Kind, Pair> = {
  canal: [
    '连接泉眼，灌溉周围六格。相邻水渠自动连通。',
    'Links to a spring or canal and waters all six neighbours.',
  ],
  sunbud: [
    '向阳产光，光足又有水时产 3 生机。阴湿时产种子。',
    'Gives light in sun and 3 vitality with sun and water. Seeds in damp shade.',
  ],
  wood: [
    '每天产种子，有水时翻倍。向背光方向投下两格阴影。',
    'Grows seeds. Water doubles the harvest. Casts two hexes of shade.',
  ],
  morel: [
    '喜阴。阴湿时产 5 生机和 1 种子，干燥阴影中产 2 生机。',
    'Thrives in shade. Damp shade yields 5 vitality and a seed. Dry shade yields 2 vitality.',
  ],
  hive: [
    '每株相邻且见光的向阳花提供 3 生机。旁边果林再加 1。',
    'Each sunny neighbouring sunbud adds 3 vitality. An adjacent orchard adds 1.',
  ],
  mill: [
    '相邻六面至少四面没有高大建筑时，产 3 光与 3 生机。风天增产。',
    'Gives 3 light and 3 vitality with four sides clear of tall neighbours. Loves wind.',
  ],
  lens: [
    '受光后沿箭头照亮三格，可接力。树、风车或山岩会挡光。转动免费。',
    'Direct or relayed light reaches 3 hexes. Trees, mills and crags stop beams. Rotate for free.',
  ],
  lodge: [
    '相邻设施种类越多越好。至少三种时额外产 3 生机、1 种子。',
    'Rewards different neighbours. Three or more kinds add 3 vitality and 1 seed.',
  ],
  spring: [
    '永久水源。水渠接在旁边即可引水。每天基础收入为 2 光、2 种子。',
    'Permanent water. Build an adjacent canal. Base income is 2 light and 2 seeds a day.',
  ],
  field: [
    '选择下方设施，再选择空地，预览本日收成。',
    'Pick a building below and an empty meadow to preview the harvest.',
  ],
  altar: [
    '接通水路，同时满足光照条件，在收获时唤醒。',
    'Connect to water and meet the light condition at harvest.',
  ],
  rock: [
    '无法搬动，向背光方向投下三格阴影，也会阻挡镜塔。',
    'Fixed. Casts three tiles of shade and blocks light beams.',
  ],
}
export const weatherName: Record<Sky, Pair> = {
  clear: ['晴朗', 'Clear'],
  mist: ['薄雾', 'Mist'],
  wind: ['长风', 'Wind'],
  rain: ['微雨', 'Rain'],
  warm: ['暖阳', 'Warm'],
}
export const weatherIcon: Record<Sky, Icon> = {
  clear: 'light',
  rain: 'rain',
  wind: 'wind',
  mist: 'mist',
  warm: 'warm',
}
export const effect: Record<Sky, Pair> = {
  clear: ['日照正常', 'Normal sunlight'],
  rain: ['植物全部有水', 'All crops watered'],
  wind: ['风车额外产出', 'Extra mill output'],
  mist: ['阴影延长一格', 'Shade extends by one'],
  warm: ['见光作物额外产光', 'Sunlit crops gain light'],
}
export const needs: Record<Need, Pair> = {
  day: ['日辉', 'Dawn'],
  shade: ['月荫', 'Dusk'],
  ray: ['折光', 'Prism'],
}
export const conditions: Record<Need, Pair> = {
  day: ['通水、见光', 'Water + sunlight'],
  shade: ['通水、遮阴', 'Water + shade'],
  ray: ['通水、镜塔照射', 'Water + lens beam'],
}
export const symbols: Record<Need, Icon> = { day: 'light', shade: 'shade', ray: 'action' }
export const gifts: Record<Charm, [Pair, Pair, Icon]> = {
  rainjar: [
    ['雨露瓶', 'Dew jar'],
    ['湿润作物每天额外产 1 生机。', 'Each watered crop gains 1 vitality a day.'],
    'drop',
  ],
  goldleaf: [
    ['金箔叶', 'Gilt petal'],
    ['见光的向阳花额外产 1 生机。', 'Sunlit sunbuds gain 1 vitality.'],
    'light',
  ],
  spores: [
    ['月光孢子', 'Moon spores'],
    ['阴影中的绒菇额外产 2 生机。', 'Shaded morels gain 2 vitality.'],
    'shade',
  ],
  orchard: [
    ['连枝', 'Twin boughs'],
    ['彼此相邻的果林各增产 2 生机。', 'Orchards with orchard neighbours gain 2 vitality.'],
    'seed',
  ],
  gears: [
    ['黄铜齿轮', 'Brass gears'],
    ['每台风车额外产 2 生机。', 'Each mill gains 2 vitality.'],
    'wind',
  ],
  star: [
    ['星屑镜', 'Star glass'],
    [
      '受光镜塔和受镜光照射的作物额外产 2 生机。',
      'Powered lenses and illuminated crops gain 2 vitality each.',
    ],
    'action',
  ],
  paths: [
    ['水草织毯', 'River moss'],
    ['每格连通的水渠每天产 1 生机。', 'Connected canals gain 1 vitality each.'],
    'life',
  ],
  birds: [
    ['旅鸟', 'Flock'],
    ['每种已建造的设施每天提供 1 生机。', 'Gain 1 vitality per different building type each day.'],
    'compass',
  ],
}
export const errors: Record<Refusal, Pair> = {
  finished: ['本岛已结束', 'This season is over'],
  empty: ['请选择地块', 'Select a hex'],
  field: ['请选择空地', 'Choose an empty meadow'],
  fixed: ['这个地块不能移除', 'This tile is permanent'],
  locked: ['稍后岛屿解锁', 'Available on later islands'],
  grown: ['已达最高等级', 'Already at full size'],
  money: ['资源不足，收获后再试', 'Harvest for more resources'],
  action: ['今日行动用尽，请收获', 'No actions left. Harvest to continue.'],
  pick: ['请先选择一份赠礼', 'Pick a gift first'],
  invalid: ['无效操作', 'Invalid action'],
}
