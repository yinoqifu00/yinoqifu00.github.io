---
permalink: /
title: ""
excerpt: ""
author_profile: true
redirect_from: 
  - /about/
  - /about.html
---

{% if site.google_scholar_stats_use_cdn %}
{% assign gsDataBaseUrl = "https://cdn.jsdelivr.net/gh/" | append: site.repository | append: "@" %}
{% else %}
{% assign gsDataBaseUrl = "https://raw.githubusercontent.com/" | append: site.repository | append: "/" %}
{% endif %}
{% assign url = gsDataBaseUrl | append: "google-scholar-stats/gs_data_shieldsio.json" %}

<span class='anchor' id='about-me'></span>

I am a second-year Ph.D. student (2025 Fall) at the College of Computer Science and Artificial Intelligence, Fudan University, advised by [Prof. Bo Dai @ HKU](https://daibo.info/) and [Prof. Dahua Lin @ CUHK](https://www.ie.cuhk.edu.hk/faculty/lin-dahua/). I am currently interning at [Shanghai AI Lab]((https://www.shlab.org.cn/)) and [Joy Future Academy(JD.com)](https://xuezeyue.github.io/), working on Generative Models for Embodied AI and Echo series.

My research interest includes World Model, 3D Generation and structured visual modeling.


# 🔥 News
- *2026.07*: &nbsp;🎉🎉 Our work MegaParts: Scaling Part-Aware 3D Object Generation to 300 Parts via Token-Efficient Autoregressive Modeling has been accepted to Siggraph Asia 2026. See you in Malaysia! 

# 📝 Publications 

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">Arxiv</div><img src='images/im.png' alt="sym" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

[Infinite Mobility: Scalable High-Fidelity Synthesis of Articulated Objects via Procedural Generation](https://arxiv.org/abs/2503.13424)

**Xinyu Lian**,  Zichao Yu, Ruiming Liang, Yitong Wang, Li Ray Luo, Kaixu Chen, Yuanzhen Zhou, Qihong Tang, Xudong Xu, Zhaoyang Lyu, Bo Dai, Jiangmiao Pang

[**Code**](https://github.com/InternRobotics/Infinite-Mobility) <strong><span class='show_paper_citations' data='DhtAFkwAAAAJ:ALROH1vI_8AC'></span></strong>
- A procedural framework for articulated objects generation. 
</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">NeurIPS 2025</div><img src='images/meshcoder.jpg' alt="sym" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

[MeshCoder: LLM-Powered Structured Mesh Code Generation from Point Clouds](https://arxiv.org/abs/2508.14879)

Bingquan Dai\*, Li Ray Luo\*, Qihong Tang, Jie Wang, **Xinyu Lian**, Hao Xu, Minghan Qin, Xudong Xu, Bo Dai, Haoqian Wang, Zhaoyang Lyu, Jiangmiao Pang

[**Code**](https://github.com/InternRobotics/MeshCoder) <strong><span class='show_paper_citations' data='DhtAFkwAAAAJ:ALROH1vI_8AC'></span></strong>
- Turning point cloud to shape code. 
</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">Siggraph Asia 2026</div><img src='images/megaparts.png' alt="sym" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

[MegaParts: Scaling Part-Aware 3D Object Generation to 300 Parts via Token-Efficient Autoregressive Modeling](https://arxiv.org/abs/2608.14783)

Manwen Liao\*, **Xinyu Lian\***, Jian Mao*, Kaixu Chen, Li Luo, Jinghao Yan, Wanshui Gan, Qiao Yu, Weitian Zhang，Chunhua Shen, Guang Chen, Bo Dai, Xudong Xu, Zhaoyang Lyu

Code coming soon! <strong><span class='show_paper_citations' data='DhtAFkwAAAAJ:ALROH1vI_8AC'></span></strong>
- Part-aware 3D generation to 300 parts. 
</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">ICLR 2027</div><img src='images/simready.png' alt="sym" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

[From Parts to Sim: Bottom-up Autoregressive Generation of Sim-Ready 3D Assets](/parts-to-sim/)

**Xinyu Lian\***, Jian Mao\*, Wanshui Gan\*, Jinghao Yan, Kaixu Chen, Manwen Liao, Weipeng Zhong, Qiao Yu, Yunsong Zhou, Jiafei Cao, Chunhua Shen, Guang Chen, Bo Dai, Zhaoyang Lyu

Code coming soon! <strong><span class='show_paper_citations' data='DhtAFkwAAAAJ:ALROH1vI_8AC'></span></strong>
- Sim-Ready 3D assets generation.
</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">ICLR 2027</div><img src='images/part_ground.png' alt="sym" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

[PartGround: Benchmarking, Analyzing, and Improving VLM-Based 3D Generation](https://arxiv.org/abs/2612.33941)

Peizhou Cao, **Xinyu Lian**, Weixin Li

Code coming soon! <strong><span class='show_paper_citations' data='DhtAFkwAAAAJ:ALROH1vI_8AC'></span></strong>
- Benchmark 3D part-aware generation ability of frontier VLMs.
</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">arXiv</div><a href="images/wet-op-bench.png"><img src="images/wet-op-bench.png" alt="WET-OP Bench overview of simulated laboratory tasks and evaluation" width="100%" loading="lazy" style="box-sizing: border-box; padding: 2em .4em .4em;"></a></div></div>
<div class='paper-box-text' markdown="1">

[Beyond Motion Execution: Benchmarking Embodied Agents on Wet-Lab Operations and Procedures](https://arxiv.org/html/2612.05836)

Xing Gao\*, Jiantong Chen\*, Zihou Zhu\*, Yude Zou\*, Xinyu Li\*, Yifei Yao, Shuai Wang, Zhaoyang Lyu, Jiafei Cao, Jianming Ma, Guanbo Jiao, Yukai Wang, Jian Mao, Kaixu Chen, **Xinyu Lian**, Shengxin Zhang, Dong Wang, Dongzhan Zhou, Ning Gao, Haoxiang Ma, Ningyu Yan, Bin Zhao, Weinan Zhang, Chunhua Shen

[**Project Page**](https://sage-physicalai.github.io/Wet-OP-Bench-doc/)

- WET-OP Bench evaluates whether dual-arm robots achieve the intended outcomes across 20 simulated laboratory tasks.
</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">arXiv</div><a href="images/echo-roboworld.png"><img src="images/echo-roboworld.png" alt="Echo-RoboWorld overview of robot video generation and training data" width="100%" loading="lazy" style="box-sizing: border-box; padding: 2em .4em .4em;"></a></div></div>
<div class='paper-box-text' markdown="1">

[Action-Conditioned Video World Model as a Generalist Robotic Data Platform](https://arxiv.org/abs/2612.18985)

Weiyang Jin, Haoyu Wu, Songchun Zhang, Jun-hao Zhuang, Yaowei Li, Zihan Su, Yuming Li, Haoran Li, **Xinyu Lian**, Xiaoxiao Ma, Sihan Xu, Shuai Liu, Haoyang Huang, Zeyue Xue, Nan Duan, Xihui Liu

[**Project Page**](https://waynejin0918.github.io/echo-roboworld-page/) · [**Code**](https://github.com/WayneJin0918/Echo-RoboWorld)

- Echo-RoboWorld generates first-person robot videos and pairs them with the original action commands for policy training.
</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">arXiv</div><a href="images/discomesh.webp"><img src="images/discomesh.webp" alt="DisCoMesh generates detailed 3D meshes and edits one wing of an eagle" width="100%" loading="lazy" style="box-sizing: border-box; padding: 2em .4em .4em;"></a></div></div>
<div class='paper-box-text' markdown="1">

[DisCoMesh: Efficient and Flexible Artist Mesh Generation via Sparse Computation powered Discrete Diffusion](https://arxiv.org/abs/2612.42270)

Kaixu Chen, **Xinyu Lian**, Weipeng Zhong, Li Luo, Bo Dai, Feng Zhao, Zhaoyang Lyu

[**Project Page**](https://moondok.github.io/research/projects/DisCoMesh/) · [**Code**](https://github.com/Moondok/DisCoMesh)

- DisCoMesh generates 3D mesh parts in parallel and lets artists regenerate a single part while keeping the rest of the mesh intact.
</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge">arXiv</div><a href="images/spatial-coding-first-exam.webp"><img src="images/spatial-coding-first-exam.webp" alt="Spatial Coding First Exam compares scene reconstructions for driving, indoor and tabletop scenes and tests them in robot manipulation tasks." width="100%" loading="lazy" style="box-sizing: border-box; padding: 2em .4em .4em;"></a></div></div>
<div class='paper-box-text' markdown="1">

[Spatial Coding First Exam: Evaluating Native Spatial Coding of VLMs in Metric Space](https://arxiv.org/abs/2612.39846)

Wanshui Gan\*, Jinghao Yan\*, Kaixu Chen\*, **Xinyu Lian\***, Qiao Yu\*, Junjie Liu, Jinlong Jiang, Yingxiang Xu, Xueyuan Wei, Yixuan Yang, Xudong Xu, Peizhou Cao, Tao Lu, Linna Yin, Zhaoyang Lyu, Tianfan Xue, Bin Zhao, Chunhua Shen, Weinan Zhang

<small>&#42; Core contributor</small>

[**Project Page**](https://ganwanshui.github.io/Spatial-Coding-First-Exam/) · [**Code**](https://github.com/GANWANSHUI/Spatial-Coding-First-Exam) · [**Hugging Face**](https://huggingface.co/papers/2612.39846)

- Spatial Coding First Exam tests how accurately vision-language models can turn a single image into an executable 3D scene at real-world scale.
</div>
</div>

- More works regarding artist mesh generation voxel neural renderer and scene-level real2sim are coming!

# 📖 Educations
- *2021.09 - 2025.06*, B.E., School of Computer Science and Technology, South China University of Technology. 
- *2025.09 - 2030.06(now)*, PhD., College of Computer Science and Artificial Intelligence, Fudan University. 


# 💻 Internships
- *2024.10 till now*, [Shanghai AI Lab, Physical Intelligence Center](https://www.shlab.org.cn/), China. Working with [Zhaoyang Lyu](https://zhaoyanglyu.github.io/)
- *2026.09 till now*, [JD.com, Joy Future Academy](https://research.joyai.com/), China. Working with [Zeyue Xue](https://xuezeyue.github.io/)

# Wechat
If you are interested in my work or have internship offers, welcome to connect with me via wechat:
<div><div class="badge">Wechat</div><img src='images/20261118-230206.jpg' alt="sym" width="100%"></div>
