/* 校园取餐现场的群聊消息与现场动静 */
export const EVENTS = Object.freeze({
  university: Object.freeze({
    watcher: '下课取餐的同学',
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '宿舍群寻物',
      summary: '群里有人晒送达照片问外卖去哪了',
      text: '宿舍群里有人晒出送达照片问外卖去哪了,附近同学开始互相提醒,接下来几次下手更容易被注意。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '校卫巡逻经过',
      summary: '校卫从宿舍楼下货架旁走过',
      text: '校卫从宿舍楼下货架旁走过并多看了两眼,认生面孔的人多了,这两次下手别恋战。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '下课取餐潮',
      summary: '下课铃响,取餐的人挤成一团',
      text: '下课铃响,同学们围在货架前翻找自己的外卖,人群正好挡住旁人的视线。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '有人折返',
      summary: '刚走开的同学又折回来拿落下的东西',
      text: '刚走开的同学又折回来拿落下的东西,你手上还攥着袋子。'
    })
  }),
  office: Object.freeze({
    watcher: '课间往来的师生',
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '课程群提醒',
      summary: '有人在教学楼群问谁拿错了外卖',
      text: '有人在课程群里问谁拿错了连廊取餐台的外卖,课间经过的人开始注意货架,接下来几次更容易被认出来。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '有老师经过',
      summary: '课间有老师从连廊走过',
      text: '课间有老师从连廊走过,顺手扫了一眼取餐台,这两次收着点。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '课间人流',
      summary: '换教室的人挤在取餐台前',
      text: '下课换教室的人挤在取餐台前找餐,人群正好挡住旁人的视线。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '有人回头核对',
      summary: '取餐的人举着手机对订单',
      text: '取餐的人举着手机对着餐盒核对,抬头往货架这边看了一眼。'
    })
  }),
  market: Object.freeze({
    watcher: '饭点找餐的人',
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '食堂群寻物',
      summary: '群里都在说饭点总少外卖',
      text: '食堂群里都在说饭点总有人找不到自己的外卖,取餐的人开始互相提防,接下来几次下手更容易被注意。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '有人比对订单',
      summary: '同学凑在临时架前逐个核对名字',
      text: '几个同学凑在临时架前逐个核对名字和手机号尾号,这两次别贪。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '饭点高峰',
      summary: '食堂北侧挤满找餐的人',
      text: '饭点高峰来了,食堂北侧挤满找餐的人,喊名字声此起彼伏,正好挡住旁人视线。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '有人喊住',
      summary: '有人在临时架前喊了一声等一下',
      text: '有人在临时架前喊了一声等一下,像是发现自己的餐不对。'
    })
  }),
  luxury: Object.freeze({
    watcher: '校门口来往的人',
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '校园墙寻物',
      summary: '校园墙有人发校门口外卖被顺走的帖子',
      text: '校园墙有人发校门口外卖被顺走的帖子,还贴了送达截图,接下来几次下手更容易被认出来。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '有人蹲着核对',
      summary: '校门口有人买了一份餐坐在旁边等',
      text: '校门口有人买了一份餐坐在旁边盯着栅栏,像是丢过餐在等人,这两次更紧。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '校门取餐潮',
      summary: '外卖车一齐到,栅栏前挤满人',
      text: '外卖车一齐到,栅栏前挤满翻找的人,猫狗也趁乱凑过来,正好挡住视线。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '有人拍视频',
      summary: '丢过餐的同学举起手机对着栅栏',
      text: '丢过餐的同学举起手机对着栅栏拍视频,看清情况再决定要不要伸手。'
    })
  })
});

/* 核对视角的群聊消息与现场动静 */
export const CATCHER_EVENTS = Object.freeze({
  university: Object.freeze({
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '宿舍群寻物',
      summary: '又有同学发外卖丢失的截图',
      text: '宿舍群又有人发外卖丢失的截图,大家开始互相提醒核对订单,可疑的人下手会更谨慎。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '校卫路过',
      summary: '校卫从宿舍楼下走过并看了眼货架',
      text: '校卫从宿舍楼下走过并看了眼货架,可疑的人会更谨慎,注意别认错正常取餐的同学。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '下课取餐潮',
      summary: '下课铃响,同学们围到货架前',
      text: '下课铃响,同学们围到货架前,人一多,顺手牵羊的人可能趁乱混进来。'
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
      title: '课程群提醒',
      summary: '有人在群里问谁拿错了连廊的外卖',
      text: '有人在课程群里问谁拿错了连廊取餐台的外卖,课间经过的人都会多留意两眼。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '老师经过',
      summary: '有老师课间从连廊走过',
      text: '有老师课间从连廊走过,顺手看了一眼取餐台,可疑的人会更谨慎。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '课间人流',
      summary: '换教室的人挤在取餐台前',
      text: '换教室的人挤在取餐台前,顺手牵羊的人可能趁乱混进来。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '有人对订单',
      summary: '有同学举着手机核对餐盒',
      text: '有同学举着手机核对餐盒,看清行为再动。'
    })
  }),
  market: Object.freeze({
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '食堂群寻物',
      summary: '食堂群说饭点总有人找不到外卖',
      text: '食堂群说饭点总有人找不到外卖,取餐的人开始互相提醒,可疑的人会更谨慎。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '同学逐个核对',
      summary: '几个同学凑在临时架前核对名字',
      text: '几个同学凑在临时架前核对名字和手机号尾号,可疑的人会更谨慎。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '饭点高峰',
      summary: '食堂北侧挤满找餐的人',
      text: '饭点高峰来了,食堂北侧挤满找餐的人,顺手牵羊的人可能趁乱混进来。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '有人围拢',
      summary: '取餐的人围到临时架前,视线被挡了一下',
      text: '取餐的人围到临时架前翻找,视线被挡了一下,看清行为再动。'
    })
  }),
  luxury: Object.freeze({
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '校园墙寻物',
      summary: '有人发校门口外卖被顺走的帖子',
      text: '校园墙有人发校门口外卖被顺走的帖子,还贴了送达截图,大家开始留神栅栏这边。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '有人蹲守',
      summary: '丢过餐的同学买了一份坐在旁边等',
      text: '丢过餐的同学买了一份坐在旁边等,可疑的人下手会更谨慎,注意别认错本校同学。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '校门取餐潮',
      summary: '外卖车一齐到,栅栏前挤满人',
      text: '外卖车一齐到,栅栏前挤满翻找的人,顺手牵羊的人可能趁乱混进来。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '有人拍视频',
      summary: '有人举起手机对着栅栏,像在留证',
      text: '有人举起手机对着栅栏,像在留证,看清行为再动。'
    })
  })
});

export function getSceneEvents(sceneId, faction = 'thief') {
  const table = faction === 'catcher' ? CATCHER_EVENTS : EVENTS;
  return table[sceneId] || table.university;
}
