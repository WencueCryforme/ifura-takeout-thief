/* 校园取餐现场的群聊消息、保卫处动态与人群变化 */
export const EVENTS = Object.freeze({
  university: Object.freeze({
    watcher: '宿管阿姨',
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '宿舍群寻物',
      summary: '群里有人发外卖丢失,大家开始留意货架',
      text: '宿舍群里有人晒出送达照片问外卖去哪了,附近同学开始互相提醒,接下来几次下手更容易被注意。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '楼门口巡查',
      summary: '宿管和保安在货架附近转了一圈',
      text: '宿管和保安在楼门口货架旁多看了两眼,值守的目光更勤了,这两次下手别恋战。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '下课取餐潮',
      summary: '下课铃响,取餐的人挤成一团',
      text: '下课铃响,同学们围在货架前翻找自己的外卖,人群正好挡住值守的视线。'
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
      summary: '物业提醒最近外卖常丢,前台开始留意',
      text: '物业在群里提醒最近外卖常丢,前台开始多往货架这边看,接下来几次下手更容易被注意。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '楼层巡查',
      summary: '保安经过门厅多看了两眼',
      text: '保安经过门厅多看了两眼,前台也跟着抬头,这两次收着点。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '电梯到层',
      summary: '电梯门开,取餐的人挤在一起',
      text: '电梯叮的一声到了层,下班的人围到外卖架前,人群正好挡住前台视线。'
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
      text: '摊主群里都在说最近有人顺手拿走外卖,隔壁摊主互相帮着盯摊,接下来几次下手更容易被注意。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '巡场保安',
      summary: '夜市保安从巷口慢慢走过',
      text: '夜市保安从巷口慢慢走过,摊主抬头多看了两眼,这两次别贪。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '夜市高峰',
      summary: '摊位前挤满人,喊单声此起彼伏',
      text: '夜市高峰来了,摊位前挤满人,喊单声此起彼伏,正好挡住摊主视线。'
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
      text: '对讲机里提醒近期有住户投诉外卖少了一份,礼宾开始多留意门厅,接下来几次下手更容易被注意。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '监控巡检',
      summary: '礼宾接到监控室例行问询',
      text: '礼宾接到监控室例行问询,抬头留意门厅的频次变高,这两次更紧。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '访客到访',
      summary: '访客和快递挤在门厅,礼宾忙不过来',
      text: '访客和快递一起挤进门厅,礼宾忙得团团转,货架前暂时没人盯着。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '对讲机响起',
      summary: '礼宾猛地转头朝门厅看过来',
      text: '礼宾的对讲机突然响起,他猛地转头朝门厅这边看过来。'
    })
  })
});

/* 抓手值守时的群聊消息与现场动静: 警情通报、巡查与高峰人流 */
export const CATCHER_EVENTS = Object.freeze({
  university: Object.freeze({
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '保卫处通报',
      summary: '又有同学报案外卖丢失,值守重点加强',
      text: '保卫处刚收到几起外卖丢失报案,安排人手盯紧货架,偷手可能会更谨慎。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '保安支援',
      summary: '保安过来和你一起看货架',
      text: '保安过来和你一起看货架,可疑人员会更谨慎,注意别误拦正常同学。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '下课取餐潮',
      summary: '下课铃响,同学们围到货架前',
      text: '下课铃响,同学们围到货架前,人一多,偷手可能趁乱混进来。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '有人折返',
      summary: '有同学折回来问外卖去向',
      text: '有同学折回来问外卖去向,现场更乱了,看清行为再动。'
    })
  }),
  office: Object.freeze({
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '物业通报',
      summary: '物业通报外卖丢失投诉变多',
      text: '物业通报外卖丢失投诉变多,前台和保安都盯得更紧,偷手可能会更谨慎。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '楼层巡查',
      summary: '保安从门厅经过,顺手看了一眼货架',
      text: '保安从门厅经过,顺手看了一眼货架,可疑人员会更谨慎。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '下班取餐潮',
      summary: '下班点一到,门厅挤满取餐的人',
      text: '下班点一到,门厅挤满取餐的人,偷手可能趁乱混进来。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '电梯开门',
      summary: '电梯门开了,有同学折回来找外卖',
      text: '电梯门开了,有同学折回来找外卖,看清行为再动。'
    })
  }),
  market: Object.freeze({
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '摊主群通报',
      summary: '摊主群通报外卖丢失变多',
      text: '摊主群通报外卖丢失变多,几个摊主互相帮着盯,偷手可能会更谨慎。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '巡场保安',
      summary: '夜市保安从巷口走过来支援',
      text: '夜市保安从巷口走过来支援,可疑人员会更谨慎。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '夜市高峰',
      summary: '夜市高峰来了,人群挤在一起',
      text: '夜市高峰来了,人群挤在一起,偷手可能趁乱混进来。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '食客围拢',
      summary: '食客围到货架前,视线被挡了一下',
      text: '食客围到货架前挑外卖,视线被挡了一下,看清行为再动。'
    })
  }),
  luxury: Object.freeze({
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '礼宾对讲机',
      summary: '对讲机里提醒住户投诉外卖少了一份',
      text: '对讲机里提醒住户投诉外卖少了一份,礼宾开始多留意门厅,偷手可能会更谨慎。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '监控巡检',
      summary: '监控室例行问询,门厅盯防加强',
      text: '监控室例行问询,门厅盯防加强,可疑人员会更谨慎。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '访客高峰',
      summary: '访客和快递一起挤进门厅',
      text: '访客和快递一起挤进门厅,偷手可能趁乱混进来。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '对讲机响起',
      summary: '对讲机突然响起,有人折回来问外卖',
      text: '对讲机突然响起,有人折回来问外卖,看清行为再动。'
    })
  })
});

export function getSceneEvents(sceneId, faction = 'thief') {
  const table = faction === 'catcher' ? CATCHER_EVENTS : EVENTS;
  return table[sceneId] || table.university;
}
