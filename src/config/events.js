/* 档口突发状况: 真实校园与生活场景里的动静、提醒与折返 */
export const EVENTS = Object.freeze({
  university: Object.freeze({
    watcher: '宿管阿姨',
    crackdown: Object.freeze({
      title: '宿舍群消息',
      text: '群里有人吐槽外卖接二连三被错拿,宿管阿姨开始在值班台挨个问尾号,接下来几单风声紧。',
      orders: 3
    }),
    patrol: Object.freeze({
      title: '楼门口巡查',
      text: '宿管和保安在楼门口转了一圈,值班台抬头更勤了,这几单别恋战。',
      orders: 2
    }),
    luck: Object.freeze({
      title: '夜猫望风',
      text: '夜猫跳上纸箱朝值班台弓了弓背,宿管阿姨低头去哄猫,视线松了下来。'
    }),
    spotcheck: Object.freeze({
      title: '有人折返',
      text: '刚走开的外卖主人又折回来核对尾号,你手上还攥着袋子。'
    })
  }),
  office: Object.freeze({
    watcher: '前台小姐姐',
    crackdown: Object.freeze({
      title: '物业群通知',
      text: '物业在群里提醒最近外卖错拿多,前台开始随口问尾号,接下来几单风声紧。',
      orders: 3
    }),
    patrol: Object.freeze({
      title: '楼层巡查',
      text: '保安经过门厅多看了两眼,前台也跟着抬头,这两单收着点。',
      orders: 2
    }),
    luck: Object.freeze({
      title: '前台来电',
      text: '前台电话突然响起,小姐姐转身去接电话,视线松了下来。'
    }),
    spotcheck: Object.freeze({
      title: '突然抬头',
      text: '前台像是听见动静,停下手里的活朝外卖架看过来。'
    })
  }),
  market: Object.freeze({
    watcher: '摊主',
    crackdown: Object.freeze({
      title: '摊主群消息',
      text: '摊主群里都在说最近有人顺手拿错外卖,隔壁摊主互相帮着盯摊,风声紧了几单。',
      orders: 3
    }),
    patrol: Object.freeze({
      title: '巡场保安',
      text: '夜市保安从巷口慢慢走过,摊主抬头多看了两眼,这两单别贪。',
      orders: 2
    }),
    luck: Object.freeze({
      title: '隔壁吆喝',
      text: '隔壁摊位突然大声吆喝起来,摊主扭头去搭话,视线移开了。'
    }),
    spotcheck: Object.freeze({
      title: '摊主回头',
      text: '摊主像是察觉了什么,猛地回头看向自己的摊位。'
    })
  }),
  luxury: Object.freeze({
    watcher: '值班礼宾',
    crackdown: Object.freeze({
      title: '礼宾对讲机',
      text: '对讲机里提醒近期有住户投诉外卖错拿,礼宾开始逐袋核对尾号,接下来几单风险上升。',
      orders: 3
    }),
    patrol: Object.freeze({
      title: '监控巡检',
      text: '礼宾接到监控室例行问询,抬头留意门厅的频次变高,这两单更紧。',
      orders: 2
    }),
    luck: Object.freeze({
      title: '电梯到层',
      text: '电梯叮的一声到了层,礼宾转身去迎住户,视线松了下来。'
    }),
    spotcheck: Object.freeze({
      title: '对讲机响起',
      text: '礼宾的对讲机突然响起,他猛地转头朝外卖架这边看过来。'
    })
  })
});

export function getSceneEvents(sceneId) {
  return EVENTS[sceneId] || EVENTS.university;
}
