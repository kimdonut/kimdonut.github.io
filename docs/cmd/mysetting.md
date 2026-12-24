---
layout: default
title: 내설정
permalink: /cmd/mysetting.html
route: /cmd/mysetting
category: 츠리 키우기
searchable: true
command: true
---

# 내설정

본인 정보를 확인하거나 수정합니다.

- -내설정 `모드:상메|색상|배너` `내용`
  - -내설정 상메 `메시지`
    - `프로필`에 표시되는 상태 메시지를 설정합니다.
    - `-비공개` 문구를 상태 메시지에 넣으면 프로필이 비공개로 전환됩니다.
    - 프로필이 비공개로 전환되면 타인이 본인의 프로필(인벤토리) 열람 및 송금이 제한됩니다.
  - -내설정 색상 `코드`
    - 봇 메시지 색상을 설정합니다. 색상은 hex code만 사용할 수 있습니다.
    - 색상은 [여기를](https://www.google.com/search?q=color+picker) 클릭해 찾을 수 있습니다.
  - -내설정 배너 `링크`
    - `지갑`에 표시되는 배너를 설정합니다.
    - 배너는 https://imgur.com/ 사이트 링크로만 등록할 수 있습니다.
    - 배너는 .jpg / .png / .gif 확장자만 등록할 수 있습니다.

> -내설정  
> -내설정 상메 안녕하세요.  
> -내설정 색상 #fcba03  
> -내설정 배너 https://imgur.com/img.jpg

> **참고** · 배너 설정은 후원자 전용 특전입니다.

![명령어:내설정](/file/img/mysetting.webp)
