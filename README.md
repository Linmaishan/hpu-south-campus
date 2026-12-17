# 河南理工大学南校区三维沙盘

**[打开三维校园](https://linmaishan.github.io/hpu-south-campus/)** · [正北俯视图](HPU-4.png) · [世纪广场](HPU-2.png) · [东区体育场](HPU-3.png)

![南校区鸟瞰](HPU-1.png)

## 浏览校园

使用支持 WebGL 的新版浏览器。初次打开约需加载 14.5 MB，移动设备建议横屏浏览。下方可切换六个视角，右上角可开关地标名称。

| 操作 | 手机 | 电脑 |
| --- | --- | --- |
| 旋转 | 单指拖动 | 左键拖动 |
| 缩放 | 双指捏合 | 滚轮 |
| 平移 | 双指拖动 | 右键拖动 |

## 下载与编辑

- [HPU.html](HPU.html) 内嵌模型和查看器，下载后可在支持本地 HTML 的浏览器中离线打开。
- [HPU.blend](HPU.blend) 包含可编辑的 Blender 4.3 场景、灯光及四台相机。可在集合 07 隐藏规划及在建建筑。
- [HPU.glb](HPU.glb) 为带材质的通用三维模型。

## 重新构建

在仓库根目录运行 `python viewer.py`，即可从 GLB、网页模板和 vendor 中的依赖生成 HPU.html 与 index.html。运行 `python verify.py` 可核对网页与模型的一致性。网页使用 Three.js 及 OrbitControls，许可见 [vendor/LICENSE](vendor/LICENSE)。

如需重新建模和渲染，在 Python 3.11 独立环境安装 bpy 4.3.0、NumPy 1.26.4 和 Shapely 2.2.0，依次运行以下命令。生成结果会覆盖同名文件，请先保存手动修改。

```sh
python campus.py glb
python campus.py final
python viewer.py
python verify.py
```

## 资料与精度

本项目是非官方示意模型。布局参考校方 [2025 年 6 月校园平面图](https://xcb.hpu.edu.cn/info/1007/2435.htm)，建筑外观参考 [校园建设成果回顾](https://www.hpu.edu.cn/info/1094/3851.htm) 和 [校园风光](https://www6.hpu.edu.cn/web5/zsxxw/xyfg.htm)。部分楼高、立面和绿化经过估算，网页与渲染图同时展示图中规划及在建项目。仅供浏览和展示，不适合测量、施工或精确导航。详见 [建模说明](说明.txt)。
