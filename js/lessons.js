import { parseCard } from './engine.js';

export const SCRIPTED_LESSONS = [
  {
    id: 'lesson1',
    title: 'গেম ১: পয়েন্ট, কল ও সাধারণ চাল',
    subtitle: 'Call Bridge থেকে ২৯-এর মূল পার্থক্য হাতে-কলমে শেখো',
    handsFirst4: [
      ['H_J', 'H_9', 'S_J', 'C_7'].map(parseCard),
      ['S_A', 'S_Q', 'D_9', 'C_K'].map(parseCard),
      ['C_J', 'C_9', 'D_10', 'H_7'].map(parseCard),
      ['D_J', 'S_9', 'H_A', 'H_K'].map(parseCard),
    ],
    handsNext4: [
      ['H_10', 'D_A', 'S_8', 'C_8'].map(parseCard),
      ['H_8', 'D_K', 'S_7', 'C_10'].map(parseCard),
      ['S_10', 'D_7', 'C_Q', 'H_Q'].map(parseCard),
      ['D_Q', 'D_8', 'S_K', 'C_A'].map(parseCard),
    ],
    bidScript: {
      introVoice: 'l1_intro',
      introText: 'স্বাগতম ২৯ (Twenty-Nine) খেলায়! কল ব্রিজের সাথে বড় পার্থক্য হলো এখানে গোলাম (J) সবচেয়ে বড় (৩ পয়েন্ট), তারপর ৯ (২ পয়েন্ট), টেক্কা A (১ পয়েন্ট) আর ১০ (১ পয়েন্ট)। K, Q, 8, 7 এর কোনো পয়েন্ট নেই! তোমার হাতে ২টি গোলাম ও ১টি ৯ আছে—মোট ৮ পয়েন্ট! শুরুতে ১৬ কল করো।',
      forcedBid: 16,
      aiBids: [null, null, null], // East, Partner, West pass
      trumpVoice: 'l1_trump',
      trumpText: 'দারুণ! তুমি ১৬ কল জিতেছ। এবার লুকানো ট্রাম্প বা রং (Hidden Trump) বেছে নাও। তোমার হাতে ♥ হরতনের J আর ৯ আছে, তাই ♥ হরতন (Hearts) বেছে নাও!',
      forcedTrump: 'H',
    },
    deal2Voice: 'l1_deal2',
    deal2Text: 'এখন সবার হাতে বাকি ৪টি করে কার্ড আসলো (মোট ৮টি কার্ড)। মনে রেখো, তোমার রং (♥) অন্যরা জানে না! প্রথম চাল তুমি দাও—হাতের সবচেয়ে বড় কার্ড ♥ গোলাম (J) খেলো।',
    playCues: {
      // Keyed by trickIdx (0..7) for player 0's turn
      0: {
        forcedCard: 'H_J',
        voice: 'l1_t0',
        text: '♥ গোলাম (J) খেলো! ২৯-এ গোলাম সবচেয়ে শক্তিশালী কার্ড (৩ পয়েন্ট) এবং চাল জেতার সেরা অস্ত্র।'
      },
      1: {
        forcedCard: 'S_J',
        voice: 'l1_t1',
        text: 'প্রথম চাল তুমি জিতেছ! এবার ♠ গোলাম (J) চাল দাও—দেখো পার্টনার তোমাকে পয়েন্ট দেয় কিনা!'
      },
      2: {
        forcedCard: 'H_9',
        voice: 'l1_t2',
        text: 'পার্টনার ♠ ১০ (১ পয়েন্ট) দিয়ে তোমার চাল ভরে দিয়েছে! এটাই ২৯-এর টিমওয়ার্ক। এখন ♥ ৯ (২ পয়েন্ট) খেলে টেবিল থেকে বড় কার্ড বের করো।'
      }
    }
  },
  {
    id: 'lesson2',
    title: 'গেম ২: রং দেখা ও ট্রাম্প কাটা',
    subtitle: 'কখন লুকানো রং (Trump) খুলতে হয় এবং কার্ড কাটতে হয়',
    handsFirst4: [
      ['S_J', 'S_9', 'S_7', 'D_8'].map(parseCard),
      ['D_A', 'D_10', 'H_J', 'C_9'].map(parseCard),
      ['D_7', 'D_K', 'C_J', 'H_9'].map(parseCard),
      ['D_9', 'D_J', 'H_K', 'C_A'].map(parseCard),
    ],
    handsNext4: [
      ['S_8', 'H_A', 'C_K', 'C_7'].map(parseCard),
      ['H_8', 'C_Q', 'S_10', 'D_Q'].map(parseCard),
      ['H_7', 'C_8', 'S_Q', 'H_Q'].map(parseCard),
      ['S_A', 'S_K', 'H_10', 'C_10'].map(parseCard),
    ],
    bidScript: {
      introVoice: 'l2_intro',
      introText: 'দ্বিতীয় গেমে আমরা শিখব "রং দেখা ও কাটা"। তোমার হাতে ♠ ইসকাবনের J, ৯ আর ৭ আছে। ১৬ কল করো!',
      forcedBid: 16,
      aiBids: [null, null, null],
      trumpVoice: 'l2_trump',
      trumpText: 'এবার ♠ ইসকাবন (Spades) কে লুকানো রং হিসেবে সেট করো!',
      forcedTrump: 'S',
    },
    deal2Voice: 'l2_deal2',
    deal2Text: 'বাকি ৪ কার্ড চলে এসেছে। প্রথম চালে পূর্ব (East) ♦ টেক্কা (A) খেলবে, আর তোমার হাতে ♦ ৮ আছে। নিয়ম অনুযায়ী একই রঙ (♦) খেলতে হবে।',
    leadPlayer: 1,
    playCues: {
      0: {
        forcedCard: 'D_8',
        voice: 'l2_t0',
        text: 'তোমার হাতে ♦ ৮ আছে, তাই কল ব্রিজের মতোই ♦ ৮ দিয়ে ফলো করো (যে রঙ চাল হয়েছে, তা থাকলে খেলতেই হবে)।'
      },
      1: {
        forcedCard: 'S_7',
        requireReveal: true,
        voice: 'l2_t1',
        text: 'দেখো! প্রতিপক্ষ ♦ গোলাম (৩ পয়েন্ট) ফেলেছে, আর তোমার হাতে আর কোনো ♦ নেই! এখন "রং দেখো (Reveal Trump)" বাটনে চাপ দাও এবং ছোট ট্রাম্প ♠ ৭ দিয়ে বড় চালটা কেটে নাও!'
      },
      2: {
        forcedCard: 'S_J',
        voice: 'l2_t2',
        text: 'দারুণ! রং খোলা হয়ে গেছে আর তুমি ৪ পয়েন্টের চাল কেটে নিয়েছ। এবার তোমার ♠ গোলাম (J) চাল দাও!'
      }
    }
  },
  {
    id: 'lesson3',
    title: 'গেম ৩: জোড়া (Marriage), ডাবল ও শেষ চাল',
    subtitle: 'K+Q জোড়ায় ৪ পয়েন্ট ছাড় এবং ৮ম শেষ চাল (+১ পয়েন্ট = ২৯)',
    handsFirst4: [
      ['C_J', 'C_K', 'C_Q', 'H_A'].map(parseCard),
      ['H_J', 'H_9', 'D_A', 'S_8'].map(parseCard),
      ['S_9', 'D_9', 'C_7', 'H_10'].map(parseCard),
      ['D_J', 'S_A', 'S_10', 'H_K'].map(parseCard),
    ],
    handsNext4: [
      ['C_9', 'S_J', 'D_7', 'H_7'].map(parseCard),
      ['C_10', 'D_K', 'S_7', 'H_8'].map(parseCard),
      ['D_10', 'S_Q', 'C_8', 'H_Q'].map(parseCard),
      ['C_A', 'D_Q', 'D_8', 'S_K'].map(parseCard),
    ],
    bidScript: {
      introVoice: 'l3_intro',
      introText: 'শেষ শিক্ষামূলক গেম! তোমার হাতে ♣ চিড়িয়ার J, K, Q আর ♥ A আছে। ১৭ কল করো—একটু পর মজার নিয়ম দেখবে!',
      forcedBid: 17,
      aiBids: [null, null, null],
      trumpVoice: 'l3_trump',
      trumpText: '♣ চিড়িয়া (Clubs) কে রং হিসেবে সেট করো—কারণ তোমার হাতে ♣ এর K এবং Q দুটোই আছে!',
      forcedTrump: 'C',
      forceDouble: true,
      doubleVoice: 'l3_double',
      doubleText: 'প্রতিপক্ষ তোমাকে "ডাবল (Double)" দিয়েছে! মানে এই রাউন্ডে জিতলে বা হারলে ২ পয়েন্ট করে হবে। ভয়ের কিছু নেই, আমাদের হাতে জোড়া আছে!'
    },
    deal2Voice: 'l3_deal2',
    deal2Text: 'দেখো তোমার হাতে ♣ K ও ♣ Q দুটোই আছে, একে "জোড়া (Marriage)" বলে! ট্রাম্প প্রকাশ হওয়ার পর জোড়া দেখালে তোমার টার্গেট ৪ পয়েন্ট কমে যাবে (১৭ থেকে ১৩)! আগে ♥ A চাল দাও।',
    playCues: {
      0: {
        forcedCard: 'H_A',
        voice: 'l3_t0',
        text: 'প্রথম চালে ♥ টেক্কা (A) চাল দাও।'
      },
      1: {
        forcedCard: 'C_J',
        voice: 'l3_t1',
        text: 'এখন ♣ গোলাম (J) চাল দাও—রং প্রকাশের পরই আমরা "জোড়া দেখাও" বাটন ব্যবহার করব!'
      }
    }
  }
];
