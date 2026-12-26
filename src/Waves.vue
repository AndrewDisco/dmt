<template>
  <svg
    class="waves"
    viewBox="0 0 980 230"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="spectrum">
        <stop stop-color="#bfadff" stop-opacity="0" />
        <stop offset=".4" stop-color="#9b81ff" />
        <stop offset=".72" stop-color="#9fe6ff" />
        <stop offset="1" stop-color="#ae84ff" />
      </linearGradient>
    </defs>
    <g stroke="url(#spectrum)" stroke-width=".85" fill="none">
      <path
        v-for="i in 42"
        :key="i"
        :d="`M 170 ${250 - i * 2} C 400 ${80 + i * 6}, 435 ${-110 + i * 8}, 640 ${90 + i * 3} S 918 ${25 - i * 3}, 1020 ${-30 + i * 4}`"
      />
    </g>
  </svg>
</template>
