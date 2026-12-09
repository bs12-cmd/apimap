# Mapapi 거리 계산기

OpenStreetMap Nominatim에서 실제 장소를 검색하고, 선택한 두 장소의 좌표로 직선거리를 계산하는 정적 웹앱입니다. 결과의 **지도에서 보기** 링크는 OpenStreetMap 길찾기를 엽니다.

## Vercel 배포

1. 이 폴더의 파일을 GitHub 저장소에 올립니다.
2. Vercel에서 저장소를 Import합니다.
3. 별도 빌드 명령이나 환경변수 없이 배포합니다. Vercel이 `api/geocode.js`를 서버리스 함수로 실행합니다.

## 장소 검색

`api/geocode.js`가 검색 요청을 OpenStreetMap Nominatim으로 전달합니다. 브라우저는 입력 후 사용자가 검색 버튼을 눌렀을 때만 요청하며, 같은 브라우저에서 검색 시작 간격을 1초 이상으로 유지하고 검색 결과를 메모리에 캐시합니다. Nominatim 서비스 정책에 따라 과도한 요청은 피해야 합니다.

장소 데이터 © [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright).
