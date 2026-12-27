/* 校园取餐现场的群聊消息与现场动静: 标题不超过 6 字,摘要不超过 14 字,正文不超过 32 字 */
export const EVENTS = Object.freeze({
  university: Object.freeze({
    watcher: '取餐同学',
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '宿舍群寻物',
      summary: '有人晒送达图问餐去哪了',
      text: '群里有人晒出送达图问外卖去向,接下来更容易被注意。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '校卫经过',
      summary: '校卫从货架旁走过',
      text: '校卫多看了货架两眼,下两次下手收着点。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '下课取餐潮',
      summary: '取餐人群挤成一团',
      text: '人群挡住旁人视线,掩护正好。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '有人折返',
      summary: '同学折回来找落下的东西',
      text: '他就在货架旁站着,这轮拿东西会被看个正着。'
    })
  }),
  office: Object.freeze({
    watcher: '课间路过的师生',
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '课程群提醒',
      summary: '群里有人问谁拿错了餐',
      text: '课程群在核对连廊外卖,接下来更容易被认出。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '老师经过',
      summary: '老师从连廊走过',
      text: '老师扫了一眼取餐台,这两次收着点。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '课间人流',
      summary: '换教室的人挤在台前',
      text: '人群挡住旁人视线,掩护正好。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '有人回头',
      summary: '取餐同学举手机核对',
      text: '他抬头往这边看,这轮拿东西容易露馅。'
    })
  }),
  market: Object.freeze({
    watcher: '饭点找餐的人',
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '食堂群寻物',
      summary: '群里都在找丢的外卖',
      text: '饭点丢餐被反复提起,接下来更容易被注意。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '逐张核对',
      summary: '几个同学凑着核对尾号',
      text: '他们挨个核对名字尾号,这两次别贪。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '饭点高峰',
      summary: '北侧挤满找餐的人',
      text: '人群挡住旁人视线,掩护正好。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '有人喊住',
      summary: '有人喊了一声「等一下」',
      text: '有人发现餐不对正四处张望,这轮容易露馅。'
    })
  }),
  luxury: Object.freeze({
    watcher: '校门来往的人',
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '校园墙寻物',
      summary: '有人发校门丢餐帖',
      text: '寻物帖带了送达截图,接下来更容易被认出。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '有人蹲守',
      summary: '丢餐同学坐在旁边盯着',
      text: '他守在栅栏边盯着,这两次更紧。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '校门取餐潮',
      summary: '外卖车到,栅栏前挤满人',
      text: '人车挤成一团,视线被挡住。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '有人拍视频',
      summary: '有人举手机对着栅栏',
      text: '镜头正对着这边,这轮拿东西容易被拍到。'
    })
  })
});

/* 核对视角的群聊消息与现场动静 */
export const CATCHER_EVENTS = Object.freeze({
  university: Object.freeze({
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '宿舍群寻物',
      summary: '群里又发丢餐截图',
      text: '丢餐截图多了,可疑的人会更谨慎。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '校卫路过',
      summary: '校卫扫了一眼货架',
      text: '校卫多看了两眼,别认错正常取餐的同学。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '下课取餐潮',
      summary: '同学围到货架前',
      text: '人一多,顺手牵羊的容易混进来。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '有人折返',
      summary: '同学折返问外卖去向',
      text: '现场乱了,这轮对方走得快,看准再拦。'
    })
  }),
  office: Object.freeze({
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '课程群提醒',
      summary: '群里问谁拿错连廊外卖',
      text: '群里在核对连廊外卖,可疑的人更谨慎。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '老师经过',
      summary: '老师扫了一眼取餐台',
      text: '老师多看了一眼,别认错人。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '课间人流',
      summary: '换教室的人挤在台前',
      text: '人一多,顺手牵羊的容易混进来。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '有人核对',
      summary: '同学举手机核对餐盒',
      text: '这轮对方走得快,看准再拦。'
    })
  }),
  market: Object.freeze({
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '食堂群寻物',
      summary: '群里说饭点总丢餐',
      text: '群里反复提丢餐,可疑的人更谨慎。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '逐张核对',
      summary: '同学凑着核对名字尾号',
      text: '他们盯得紧,可疑的人更谨慎。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '饭点高峰',
      summary: '北侧挤满找餐的人',
      text: '人一多,顺手牵羊的容易混进来。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '有人围拢',
      summary: '找餐的人围到架前',
      text: '视线被挡了一下,这轮对方走得快。'
    })
  }),
  luxury: Object.freeze({
    crackdown: Object.freeze({
      channel: '群聊消息',
      title: '校园墙寻物',
      summary: '有人发校门丢餐帖',
      text: '寻物帖带了截图,大家开始留意栅栏。',
      orders: 3
    }),
    patrol: Object.freeze({
      channel: '现场动静',
      title: '有人蹲守',
      summary: '丢餐同学坐在旁边等',
      text: '别认错本校同学,可疑的人更谨慎。',
      orders: 2
    }),
    luck: Object.freeze({
      channel: '现场动静',
      title: '校门取餐潮',
      summary: '外卖车到,栅栏前挤满人',
      text: '人一多,顺手牵羊的容易混进来。'
    }),
    spotcheck: Object.freeze({
      channel: '现场动静',
      title: '有人拍摄',
      summary: '有人举手机对着栅栏',
      text: '这轮对方走得快,看清再拦。'
    })
  })
});

export function getSceneEvents(sceneId, faction = 'thief') {
  const table = faction === 'catcher' ? CATCHER_EVENTS : EVENTS;
  return table[sceneId] || table.university;
}
