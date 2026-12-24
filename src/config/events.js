/* 群聊消息与现场动静: 校园生活语境下的通知摘要与详情 */
export const EVENTS = Object.freeze({
  university: Object.freeze({
    watcher: '宿管阿姨',
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '宿舍群消息',
      summary: '群里聊起门口外卖总不见,宿管开始留意货架',
      text: '宿舍群里有人问谁把门口的外卖顺走了,宿管阿姨搬着凳子坐到值班台边,接下来几轮风声紧。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '楼门口巡查',
      summary: '宿管和保安在楼门口转了一圈',
      text: '宿管和保安在楼门口转了一圈,值班台抬头更勤了,这两轮别恋战。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '夜猫望风',
      summary: '夜猫跳上纸箱,宿管低头去哄猫',
      text: '夜猫跳上纸箱朝值班台弓了弓背,宿管阿姨低头去哄猫,视线松了下来。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '有人折返',
      summary: '刚走开的同学又折回来拿落下的东西',
      text: '刚走开的同学又折回来拿落下的东西,你手上还攥着袋子。'
    })
  }),
  office: Object.freeze({
    watcher: '前台小姐姐',
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '物业群通知',
      summary: '物业在群里提醒最近外卖常丢',
      text: '物业在群里提醒最近外卖常丢,前台开始多往货架这边看,接下来几轮风声紧。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '楼层巡查',
      summary: '保安经过门厅多看了两眼',
      text: '保安经过门厅多看了两眼,前台也跟着抬头,这两轮收着点。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '前台来电',
      summary: '前台转身去接电话',
      text: '前台电话突然响起,小姐姐转身去接电话,视线松了下来。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '突然抬头',
      summary: '前台像是听见动静,朝货架看过来',
      text: '前台像是听见动静,停下手里的活朝外卖架看过来。'
    })
  }),
  market: Object.freeze({
    watcher: '摊主',
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '摊主群消息',
      summary: '群里都在说有人顺走外卖',
      text: '摊主群里都在说最近有人顺手拿走外卖,隔壁摊主互相帮着盯摊,风声紧了几轮。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '巡场保安',
      summary: '夜市保安从巷口慢慢走过',
      text: '夜市保安从巷口慢慢走过,摊主抬头多看了两眼,这两轮别贪。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '隔壁吆喝',
      summary: '摊主扭头去搭话',
      text: '隔壁摊位突然大声吆喝起来,摊主扭头去搭话,视线移开了。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '摊主回头',
      summary: '摊主猛地回头看向摊位',
      text: '摊主像是察觉了什么,猛地回头看向自己的摊位。'
    })
  }),
  luxury: Object.freeze({
    watcher: '值班礼宾',
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '礼宾对讲机',
      summary: '对讲机里提醒近期有住户投诉外卖少了一份',
      text: '对讲机里提醒近期有住户投诉外卖少了一份,礼宾开始多留意门厅,接下来几轮风险上升。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '监控巡检',
      summary: '礼宾接到监控室例行问询',
      text: '礼宾接到监控室例行问询,抬头留意门厅的频次变高,这两轮更紧。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '电梯到层',
      summary: '礼宾转身去迎住户',
      text: '电梯叮的一声到了层,礼宾转身去迎住户,视线松了下来。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '对讲机响起',
      summary: '礼宾猛地转头朝门厅看过来',
      text: '礼宾的对讲机突然响起,他猛地转头朝门厅这边看过来。'
    })
  })
});

export function getSceneEvents(sceneId) {
  return EVENTS[sceneId] || EVENTS.university;
}
