/* 数据与格式 */
(function () {
  const { el, row, btns, btn, note, table, textField, selectField, area, outArea, copyBtn, convert, download } = TT;

  /* ---------- 二维码编码核心 ----------
     qrcode-generator v2.0.4，作者 Kazuhiko Arase，MIT 许可，原样内联以便离线使用。
     只用到 qrcode(typeNumber, ecc) / addData / make / getModuleCount / isDark。 */
//---------------------------------------------------------------------
//
// QR Code Generator for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//  http://www.opensource.org/licenses/mit-license.php
//
// The word 'QR Code' is registered trademark of
// DENSO WAVE INCORPORATED
//  http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------

var qrcode = function() {

  //---------------------------------------------------------------------
  // qrcode
  //---------------------------------------------------------------------

  /**
   * qrcode
   * @param typeNumber 1 to 40
   * @param errorCorrectionLevel 'L','M','Q','H'
   */
  var qrcode = function(typeNumber, errorCorrectionLevel) {

    var PAD0 = 0xEC;
    var PAD1 = 0x11;

    var _typeNumber = typeNumber;
    var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
    var _modules = null;
    var _moduleCount = 0;
    var _dataCache = null;
    var _dataList = [];

    var _this = {};

    var makeImpl = function(test, maskPattern) {

      _moduleCount = _typeNumber * 4 + 17;
      _modules = function(moduleCount) {
        var modules = new Array(moduleCount);
        for (var row = 0; row < moduleCount; row += 1) {
          modules[row] = new Array(moduleCount);
          for (var col = 0; col < moduleCount; col += 1) {
            modules[row][col] = null;
          }
        }
        return modules;
      }(_moduleCount);

      setupPositionProbePattern(0, 0);
      setupPositionProbePattern(_moduleCount - 7, 0);
      setupPositionProbePattern(0, _moduleCount - 7);
      setupPositionAdjustPattern();
      setupTimingPattern();
      setupTypeInfo(test, maskPattern);

      if (_typeNumber >= 7) {
        setupTypeNumber(test);
      }

      if (_dataCache == null) {
        _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
      }

      mapData(_dataCache, maskPattern);
    };

    var setupPositionProbePattern = function(row, col) {

      for (var r = -1; r <= 7; r += 1) {

        if (row + r <= -1 || _moduleCount <= row + r) continue;

        for (var c = -1; c <= 7; c += 1) {

          if (col + c <= -1 || _moduleCount <= col + c) continue;

          if ( (0 <= r && r <= 6 && (c == 0 || c == 6) )
              || (0 <= c && c <= 6 && (r == 0 || r == 6) )
              || (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
            _modules[row + r][col + c] = true;
          } else {
            _modules[row + r][col + c] = false;
          }
        }
      }
    };

    var getBestMaskPattern = function() {

      var minLostPoint = 0;
      var pattern = 0;

      for (var i = 0; i < 8; i += 1) {

        makeImpl(true, i);

        var lostPoint = QRUtil.getLostPoint(_this);

        if (i == 0 || minLostPoint > lostPoint) {
          minLostPoint = lostPoint;
          pattern = i;
        }
      }

      return pattern;
    };

    var setupTimingPattern = function() {

      for (var r = 8; r < _moduleCount - 8; r += 1) {
        if (_modules[r][6] != null) {
          continue;
        }
        _modules[r][6] = (r % 2 == 0);
      }

      for (var c = 8; c < _moduleCount - 8; c += 1) {
        if (_modules[6][c] != null) {
          continue;
        }
        _modules[6][c] = (c % 2 == 0);
      }
    };

    var setupPositionAdjustPattern = function() {

      var pos = QRUtil.getPatternPosition(_typeNumber);

      for (var i = 0; i < pos.length; i += 1) {

        for (var j = 0; j < pos.length; j += 1) {

          var row = pos[i];
          var col = pos[j];

          if (_modules[row][col] != null) {
            continue;
          }

          for (var r = -2; r <= 2; r += 1) {

            for (var c = -2; c <= 2; c += 1) {

              if (r == -2 || r == 2 || c == -2 || c == 2
                  || (r == 0 && c == 0) ) {
                _modules[row + r][col + c] = true;
              } else {
                _modules[row + r][col + c] = false;
              }
            }
          }
        }
      }
    };

    var setupTypeNumber = function(test) {

      var bits = QRUtil.getBCHTypeNumber(_typeNumber);

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
      }

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
      }
    };

    var setupTypeInfo = function(test, maskPattern) {

      var data = (_errorCorrectionLevel << 3) | maskPattern;
      var bits = QRUtil.getBCHTypeInfo(data);

      // vertical
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 6) {
          _modules[i][8] = mod;
        } else if (i < 8) {
          _modules[i + 1][8] = mod;
        } else {
          _modules[_moduleCount - 15 + i][8] = mod;
        }
      }

      // horizontal
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 8) {
          _modules[8][_moduleCount - i - 1] = mod;
        } else if (i < 9) {
          _modules[8][15 - i - 1 + 1] = mod;
        } else {
          _modules[8][15 - i - 1] = mod;
        }
      }

      // fixed module
      _modules[_moduleCount - 8][8] = (!test);
    };

    var mapData = function(data, maskPattern) {

      var inc = -1;
      var row = _moduleCount - 1;
      var bitIndex = 7;
      var byteIndex = 0;
      var maskFunc = QRUtil.getMaskFunction(maskPattern);

      for (var col = _moduleCount - 1; col > 0; col -= 2) {

        if (col == 6) col -= 1;

        while (true) {

          for (var c = 0; c < 2; c += 1) {

            if (_modules[row][col - c] == null) {

              var dark = false;

              if (byteIndex < data.length) {
                dark = ( ( (data[byteIndex] >>> bitIndex) & 1) == 1);
              }

              var mask = maskFunc(row, col - c);

              if (mask) {
                dark = !dark;
              }

              _modules[row][col - c] = dark;
              bitIndex -= 1;

              if (bitIndex == -1) {
                byteIndex += 1;
                bitIndex = 7;
              }
            }
          }

          row += inc;

          if (row < 0 || _moduleCount <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    };

    var createBytes = function(buffer, rsBlocks) {

      var offset = 0;

      var maxDcCount = 0;
      var maxEcCount = 0;

      var dcdata = new Array(rsBlocks.length);
      var ecdata = new Array(rsBlocks.length);

      for (var r = 0; r < rsBlocks.length; r += 1) {

        var dcCount = rsBlocks[r].dataCount;
        var ecCount = rsBlocks[r].totalCount - dcCount;

        maxDcCount = Math.max(maxDcCount, dcCount);
        maxEcCount = Math.max(maxEcCount, ecCount);

        dcdata[r] = new Array(dcCount);

        for (var i = 0; i < dcdata[r].length; i += 1) {
          dcdata[r][i] = 0xff & buffer.getBuffer()[i + offset];
        }
        offset += dcCount;

        var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
        var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);

        var modPoly = rawPoly.mod(rsPoly);
        ecdata[r] = new Array(rsPoly.getLength() - 1);
        for (var i = 0; i < ecdata[r].length; i += 1) {
          var modIndex = i + modPoly.getLength() - ecdata[r].length;
          ecdata[r][i] = (modIndex >= 0)? modPoly.getAt(modIndex) : 0;
        }
      }

      var totalCodeCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalCodeCount += rsBlocks[i].totalCount;
      }

      var data = new Array(totalCodeCount);
      var index = 0;

      for (var i = 0; i < maxDcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < dcdata[r].length) {
            data[index] = dcdata[r][i];
            index += 1;
          }
        }
      }

      for (var i = 0; i < maxEcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < ecdata[r].length) {
            data[index] = ecdata[r][i];
            index += 1;
          }
        }
      }

      return data;
    };

    var createData = function(typeNumber, errorCorrectionLevel, dataList) {

      var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectionLevel);

      var buffer = qrBitBuffer();

      for (var i = 0; i < dataList.length; i += 1) {
        var data = dataList[i];
        buffer.put(data.getMode(), 4);
        buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
        data.write(buffer);
      }

      // calc num max data.
      var totalDataCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalDataCount += rsBlocks[i].dataCount;
      }

      if (buffer.getLengthInBits() > totalDataCount * 8) {
        throw 'code length overflow. ('
          + buffer.getLengthInBits()
          + '>'
          + totalDataCount * 8
          + ')';
      }

      // end code
      if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
        buffer.put(0, 4);
      }

      // padding
      while (buffer.getLengthInBits() % 8 != 0) {
        buffer.putBit(false);
      }

      // padding
      while (true) {

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD0, 8);

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD1, 8);
      }

      return createBytes(buffer, rsBlocks);
    };

    _this.addData = function(data, mode) {

      mode = mode || 'Byte';

      var newData = null;

      switch(mode) {
      case 'Numeric' :
        newData = qrNumber(data);
        break;
      case 'Alphanumeric' :
        newData = qrAlphaNum(data);
        break;
      case 'Byte' :
        newData = qr8BitByte(data);
        break;
      case 'Kanji' :
        newData = qrKanji(data);
        break;
      default :
        throw 'mode:' + mode;
      }

      _dataList.push(newData);
      _dataCache = null;
    };

    _this.isDark = function(row, col) {
      if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
        throw row + ',' + col;
      }
      return _modules[row][col];
    };

    _this.getModuleCount = function() {
      return _moduleCount;
    };

    _this.make = function() {
      if (_typeNumber < 1) {
        var typeNumber = 1;

        for (; typeNumber < 40; typeNumber++) {
          var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, _errorCorrectionLevel);
          var buffer = qrBitBuffer();

          for (var i = 0; i < _dataList.length; i++) {
            var data = _dataList[i];
            buffer.put(data.getMode(), 4);
            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
            data.write(buffer);
          }

          var totalDataCount = 0;
          for (var i = 0; i < rsBlocks.length; i++) {
            totalDataCount += rsBlocks[i].dataCount;
          }

          if (buffer.getLengthInBits() <= totalDataCount * 8) {
            break;
          }
        }

        _typeNumber = typeNumber;
      }

      makeImpl(false, getBestMaskPattern() );
    };

    _this.createTableTag = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var qrHtml = '';

      qrHtml += '<table style="';
      qrHtml += ' border-width: 0px; border-style: none;';
      qrHtml += ' border-collapse: collapse;';
      qrHtml += ' padding: 0px; margin: ' + margin + 'px;';
      qrHtml += '">';
      qrHtml += '<tbody>';

      for (var r = 0; r < _this.getModuleCount(); r += 1) {

        qrHtml += '<tr>';

        for (var c = 0; c < _this.getModuleCount(); c += 1) {
          qrHtml += '<td style="';
          qrHtml += ' border-width: 0px; border-style: none;';
          qrHtml += ' border-collapse: collapse;';
          qrHtml += ' padding: 0px; margin: 0px;';
          qrHtml += ' width: ' + cellSize + 'px;';
          qrHtml += ' height: ' + cellSize + 'px;';
          qrHtml += ' background-color: ';
          qrHtml += _this.isDark(r, c)? '#000000' : '#ffffff';
          qrHtml += ';';
          qrHtml += '"/>';
        }

        qrHtml += '</tr>';
      }

      qrHtml += '</tbody>';
      qrHtml += '</table>';

      return qrHtml;
    };

    _this.createSvgTag = function(cellSize, margin, alt, title) {

      var opts = {};
      if (typeof arguments[0] == 'object') {
        // Called by options.
        opts = arguments[0];
        // overwrite cellSize and margin.
        cellSize = opts.cellSize;
        margin = opts.margin;
        alt = opts.alt;
        title = opts.title;
      }

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      // Compose alt property surrogate
      alt = (typeof alt === 'string') ? {text: alt} : alt || {};
      alt.text = alt.text || null;
      alt.id = (alt.text) ? alt.id || 'qrcode-description' : null;

      // Compose title property surrogate
      title = (typeof title === 'string') ? {text: title} : title || {};
      title.text = title.text || null;
      title.id = (title.text) ? title.id || 'qrcode-title' : null;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var c, mc, r, mr, qrSvg='', rect;

      rect = 'l' + cellSize + ',0 0,' + cellSize +
        ' -' + cellSize + ',0 0,-' + cellSize + 'z ';

      qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
      qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : '';
      qrSvg += ' viewBox="0 0 ' + size + ' ' + size + '" ';
      qrSvg += ' preserveAspectRatio="xMinYMin meet"';
      qrSvg += (title.text || alt.text) ? ' role="img" aria-labelledby="' +
          escapeXml([title.id, alt.id].join(' ').trim() ) + '"' : '';
      qrSvg += '>';
      qrSvg += (title.text) ? '<title id="' + escapeXml(title.id) + '">' +
          escapeXml(title.text) + '</title>' : '';
      qrSvg += (alt.text) ? '<description id="' + escapeXml(alt.id) + '">' +
          escapeXml(alt.text) + '</description>' : '';
      qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
      qrSvg += '<path d="';

      for (r = 0; r < _this.getModuleCount(); r += 1) {
        mr = r * cellSize + margin;
        for (c = 0; c < _this.getModuleCount(); c += 1) {
          if (_this.isDark(r, c) ) {
            mc = c*cellSize+margin;
            qrSvg += 'M' + mc + ',' + mr + rect;
          }
        }
      }

      qrSvg += '" stroke="transparent" fill="black"/>';
      qrSvg += '</svg>';

      return qrSvg;
    };

    _this.createDataURL = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      return createDataURL(size, size, function(x, y) {
        if (min <= x && x < max && min <= y && y < max) {
          var c = Math.floor( (x - min) / cellSize);
          var r = Math.floor( (y - min) / cellSize);
          return _this.isDark(r, c)? 0 : 1;
        } else {
          return 1;
        }
      } );
    };

    _this.createImgTag = function(cellSize, margin, alt) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;

      var img = '';
      img += '<img';
      img += '\u0020src="';
      img += _this.createDataURL(cellSize, margin);
      img += '"';
      img += '\u0020width="';
      img += size;
      img += '"';
      img += '\u0020height="';
      img += size;
      img += '"';
      if (alt) {
        img += '\u0020alt="';
        img += escapeXml(alt);
        img += '"';
      }
      img += '/>';

      return img;
    };

    var escapeXml = function(s) {
      var escaped = '';
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charAt(i);
        switch(c) {
        case '<': escaped += '&lt;'; break;
        case '>': escaped += '&gt;'; break;
        case '&': escaped += '&amp;'; break;
        case '"': escaped += '&quot;'; break;
        default : escaped += c; break;
        }
      }
      return escaped;
    };

    var _createHalfASCII = function(margin) {
      var cellSize = 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r1, r2, p;

      var blocks = {
        '██': '█',
        '█ ': '▀',
        ' █': '▄',
        '  ': ' '
      };

      var blocksLastLineNoMargin = {
        '██': '▀',
        '█ ': '▀',
        ' █': ' ',
        '  ': ' '
      };

      var ascii = '';
      for (y = 0; y < size; y += 2) {
        r1 = Math.floor((y - min) / cellSize);
        r2 = Math.floor((y + 1 - min) / cellSize);
        for (x = 0; x < size; x += 1) {
          p = '█';

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
            p = ' ';
          }

          if (min <= x && x < max && min <= y+1 && y+1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
            p += ' ';
          }
          else {
            p += '█';
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          ascii += (margin < 1 && y+1 >= max) ? blocksLastLineNoMargin[p] : blocks[p];
        }

        ascii += '\n';
      }

      if (size % 2 && margin > 0) {
        return ascii.substring(0, ascii.length - size - 1) + Array(size+1).join('▀');
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.createASCII = function(cellSize, margin) {
      cellSize = cellSize || 1;

      if (cellSize < 2) {
        return _createHalfASCII(margin);
      }

      cellSize -= 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r, p;

      var white = Array(cellSize+1).join('██');
      var black = Array(cellSize+1).join('  ');

      var ascii = '';
      var line = '';
      for (y = 0; y < size; y += 1) {
        r = Math.floor( (y - min) / cellSize);
        line = '';
        for (x = 0; x < size; x += 1) {
          p = 1;

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
            p = 0;
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          line += p ? white : black;
        }

        for (r = 0; r < cellSize; r += 1) {
          ascii += line + '\n';
        }
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.renderTo2dContext = function(context, cellSize) {
      cellSize = cellSize || 2;
      var length = _this.getModuleCount();
      for (var row = 0; row < length; row++) {
        for (var col = 0; col < length; col++) {
          context.fillStyle = _this.isDark(row, col) ? 'black' : 'white';
          context.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
        }
      }
    }

    return _this;
  };

  //---------------------------------------------------------------------
  // qrcode.stringToBytes
  //---------------------------------------------------------------------

  qrcode.stringToBytesFuncs = {
    'default' : function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        bytes.push(c & 0xff);
      }
      return bytes;
    }
  };

  qrcode.stringToBytes = qrcode.stringToBytesFuncs['default'];

  //---------------------------------------------------------------------
  // qrcode.createStringToBytes
  //---------------------------------------------------------------------

  /**
   * @param unicodeData base64 string of byte array.
   * [16bit Unicode],[16bit Bytes], ...
   * @param numChars
   */
  qrcode.createStringToBytes = function(unicodeData, numChars) {

    // create conversion map.

    var unicodeMap = function() {

      var bin = base64DecodeInputStream(unicodeData);
      var read = function() {
        var b = bin.read();
        if (b == -1) throw 'eof';
        return b;
      };

      var count = 0;
      var unicodeMap = {};
      while (true) {
        var b0 = bin.read();
        if (b0 == -1) break;
        var b1 = read();
        var b2 = read();
        var b3 = read();
        var k = String.fromCharCode( (b0 << 8) | b1);
        var v = (b2 << 8) | b3;
        unicodeMap[k] = v;
        count += 1;
      }
      if (count != numChars) {
        throw count + ' != ' + numChars;
      }

      return unicodeMap;
    }();

    var unknownChar = '?'.charCodeAt(0);

    return function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        if (c < 128) {
          bytes.push(c);
        } else {
          var b = unicodeMap[s.charAt(i)];
          if (typeof b == 'number') {
            if ( (b & 0xff) == b) {
              // 1byte
              bytes.push(b);
            } else {
              // 2bytes
              bytes.push(b >>> 8);
              bytes.push(b & 0xff);
            }
          } else {
            bytes.push(unknownChar);
          }
        }
      }
      return bytes;
    };
  };

  //---------------------------------------------------------------------
  // QRMode
  //---------------------------------------------------------------------

  var QRMode = {
    MODE_NUMBER :    1 << 0,
    MODE_ALPHA_NUM : 1 << 1,
    MODE_8BIT_BYTE : 1 << 2,
    MODE_KANJI :     1 << 3
  };

  //---------------------------------------------------------------------
  // QRErrorCorrectionLevel
  //---------------------------------------------------------------------

  var QRErrorCorrectionLevel = {
    L : 1,
    M : 0,
    Q : 3,
    H : 2
  };

  //---------------------------------------------------------------------
  // QRMaskPattern
  //---------------------------------------------------------------------

  var QRMaskPattern = {
    PATTERN000 : 0,
    PATTERN001 : 1,
    PATTERN010 : 2,
    PATTERN011 : 3,
    PATTERN100 : 4,
    PATTERN101 : 5,
    PATTERN110 : 6,
    PATTERN111 : 7
  };

  //---------------------------------------------------------------------
  // QRUtil
  //---------------------------------------------------------------------

  var QRUtil = function() {

    var PATTERN_POSITION_TABLE = [
      [],
      [6, 18],
      [6, 22],
      [6, 26],
      [6, 30],
      [6, 34],
      [6, 22, 38],
      [6, 24, 42],
      [6, 26, 46],
      [6, 28, 50],
      [6, 30, 54],
      [6, 32, 58],
      [6, 34, 62],
      [6, 26, 46, 66],
      [6, 26, 48, 70],
      [6, 26, 50, 74],
      [6, 30, 54, 78],
      [6, 30, 56, 82],
      [6, 30, 58, 86],
      [6, 34, 62, 90],
      [6, 28, 50, 72, 94],
      [6, 26, 50, 74, 98],
      [6, 30, 54, 78, 102],
      [6, 28, 54, 80, 106],
      [6, 32, 58, 84, 110],
      [6, 30, 58, 86, 114],
      [6, 34, 62, 90, 118],
      [6, 26, 50, 74, 98, 122],
      [6, 30, 54, 78, 102, 126],
      [6, 26, 52, 78, 104, 130],
      [6, 30, 56, 82, 108, 134],
      [6, 34, 60, 86, 112, 138],
      [6, 30, 58, 86, 114, 142],
      [6, 34, 62, 90, 118, 146],
      [6, 30, 54, 78, 102, 126, 150],
      [6, 24, 50, 76, 102, 128, 154],
      [6, 28, 54, 80, 106, 132, 158],
      [6, 32, 58, 84, 110, 136, 162],
      [6, 26, 54, 82, 110, 138, 166],
      [6, 30, 58, 86, 114, 142, 170]
    ];
    var G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0);
    var G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0);
    var G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);

    var _this = {};

    var getBCHDigit = function(data) {
      var digit = 0;
      while (data != 0) {
        digit += 1;
        data >>>= 1;
      }
      return digit;
    };

    _this.getBCHTypeInfo = function(data) {
      var d = data << 10;
      while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
        d ^= (G15 << (getBCHDigit(d) - getBCHDigit(G15) ) );
      }
      return ( (data << 10) | d) ^ G15_MASK;
    };

    _this.getBCHTypeNumber = function(data) {
      var d = data << 12;
      while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
        d ^= (G18 << (getBCHDigit(d) - getBCHDigit(G18) ) );
      }
      return (data << 12) | d;
    };

    _this.getPatternPosition = function(typeNumber) {
      return PATTERN_POSITION_TABLE[typeNumber - 1];
    };

    _this.getMaskFunction = function(maskPattern) {

      switch (maskPattern) {

      case QRMaskPattern.PATTERN000 :
        return function(i, j) { return (i + j) % 2 == 0; };
      case QRMaskPattern.PATTERN001 :
        return function(i, j) { return i % 2 == 0; };
      case QRMaskPattern.PATTERN010 :
        return function(i, j) { return j % 3 == 0; };
      case QRMaskPattern.PATTERN011 :
        return function(i, j) { return (i + j) % 3 == 0; };
      case QRMaskPattern.PATTERN100 :
        return function(i, j) { return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 == 0; };
      case QRMaskPattern.PATTERN101 :
        return function(i, j) { return (i * j) % 2 + (i * j) % 3 == 0; };
      case QRMaskPattern.PATTERN110 :
        return function(i, j) { return ( (i * j) % 2 + (i * j) % 3) % 2 == 0; };
      case QRMaskPattern.PATTERN111 :
        return function(i, j) { return ( (i * j) % 3 + (i + j) % 2) % 2 == 0; };

      default :
        throw 'bad maskPattern:' + maskPattern;
      }
    };

    _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
      var a = qrPolynomial([1], 0);
      for (var i = 0; i < errorCorrectLength; i += 1) {
        a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0) );
      }
      return a;
    };

    _this.getLengthInBits = function(mode, type) {

      if (1 <= type && type < 10) {

        // 1 - 9

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 10;
        case QRMode.MODE_ALPHA_NUM : return 9;
        case QRMode.MODE_8BIT_BYTE : return 8;
        case QRMode.MODE_KANJI     : return 8;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 27) {

        // 10 - 26

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 12;
        case QRMode.MODE_ALPHA_NUM : return 11;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 10;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 41) {

        // 27 - 40

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 14;
        case QRMode.MODE_ALPHA_NUM : return 13;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 12;
        default :
          throw 'mode:' + mode;
        }

      } else {
        throw 'type:' + type;
      }
    };

    _this.getLostPoint = function(qrcode) {

      var moduleCount = qrcode.getModuleCount();

      var lostPoint = 0;

      // LEVEL1

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount; col += 1) {

          var sameCount = 0;
          var dark = qrcode.isDark(row, col);

          for (var r = -1; r <= 1; r += 1) {

            if (row + r < 0 || moduleCount <= row + r) {
              continue;
            }

            for (var c = -1; c <= 1; c += 1) {

              if (col + c < 0 || moduleCount <= col + c) {
                continue;
              }

              if (r == 0 && c == 0) {
                continue;
              }

              if (dark == qrcode.isDark(row + r, col + c) ) {
                sameCount += 1;
              }
            }
          }

          if (sameCount > 5) {
            lostPoint += (3 + sameCount - 5);
          }
        }
      };

      // LEVEL2

      for (var row = 0; row < moduleCount - 1; row += 1) {
        for (var col = 0; col < moduleCount - 1; col += 1) {
          var count = 0;
          if (qrcode.isDark(row, col) ) count += 1;
          if (qrcode.isDark(row + 1, col) ) count += 1;
          if (qrcode.isDark(row, col + 1) ) count += 1;
          if (qrcode.isDark(row + 1, col + 1) ) count += 1;
          if (count == 0 || count == 4) {
            lostPoint += 3;
          }
        }
      }

      // LEVEL3

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount - 6; col += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row, col + 1)
              &&  qrcode.isDark(row, col + 2)
              &&  qrcode.isDark(row, col + 3)
              &&  qrcode.isDark(row, col + 4)
              && !qrcode.isDark(row, col + 5)
              &&  qrcode.isDark(row, col + 6) ) {
            lostPoint += 40;
          }
        }
      }

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount - 6; row += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row + 1, col)
              &&  qrcode.isDark(row + 2, col)
              &&  qrcode.isDark(row + 3, col)
              &&  qrcode.isDark(row + 4, col)
              && !qrcode.isDark(row + 5, col)
              &&  qrcode.isDark(row + 6, col) ) {
            lostPoint += 40;
          }
        }
      }

      // LEVEL4

      var darkCount = 0;

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount; row += 1) {
          if (qrcode.isDark(row, col) ) {
            darkCount += 1;
          }
        }
      }

      var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
      lostPoint += ratio * 10;

      return lostPoint;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // QRMath
  //---------------------------------------------------------------------

  var QRMath = function() {

    var EXP_TABLE = new Array(256);
    var LOG_TABLE = new Array(256);

    // initialize tables
    for (var i = 0; i < 8; i += 1) {
      EXP_TABLE[i] = 1 << i;
    }
    for (var i = 8; i < 256; i += 1) {
      EXP_TABLE[i] = EXP_TABLE[i - 4]
        ^ EXP_TABLE[i - 5]
        ^ EXP_TABLE[i - 6]
        ^ EXP_TABLE[i - 8];
    }
    for (var i = 0; i < 255; i += 1) {
      LOG_TABLE[EXP_TABLE[i] ] = i;
    }

    var _this = {};

    _this.glog = function(n) {

      if (n < 1) {
        throw 'glog(' + n + ')';
      }

      return LOG_TABLE[n];
    };

    _this.gexp = function(n) {

      while (n < 0) {
        n += 255;
      }

      while (n >= 256) {
        n -= 255;
      }

      return EXP_TABLE[n];
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrPolynomial
  //---------------------------------------------------------------------

  function qrPolynomial(num, shift) {

    if (typeof num.length == 'undefined') {
      throw num.length + '/' + shift;
    }

    var _num = function() {
      var offset = 0;
      while (offset < num.length && num[offset] == 0) {
        offset += 1;
      }
      var _num = new Array(num.length - offset + shift);
      for (var i = 0; i < num.length - offset; i += 1) {
        _num[i] = num[i + offset];
      }
      return _num;
    }();

    var _this = {};

    _this.getAt = function(index) {
      return _num[index];
    };

    _this.getLength = function() {
      return _num.length;
    };

    _this.multiply = function(e) {

      var num = new Array(_this.getLength() + e.getLength() - 1);

      for (var i = 0; i < _this.getLength(); i += 1) {
        for (var j = 0; j < e.getLength(); j += 1) {
          num[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i) ) + QRMath.glog(e.getAt(j) ) );
        }
      }

      return qrPolynomial(num, 0);
    };

    _this.mod = function(e) {

      if (_this.getLength() - e.getLength() < 0) {
        return _this;
      }

      var ratio = QRMath.glog(_this.getAt(0) ) - QRMath.glog(e.getAt(0) );

      var num = new Array(_this.getLength() );
      for (var i = 0; i < _this.getLength(); i += 1) {
        num[i] = _this.getAt(i);
      }

      for (var i = 0; i < e.getLength(); i += 1) {
        num[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i) ) + ratio);
      }

      // recursive call
      return qrPolynomial(num, 0).mod(e);
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // QRRSBlock
  //---------------------------------------------------------------------

  var QRRSBlock = function() {

    var RS_BLOCK_TABLE = [

      // L
      // M
      // Q
      // H

      // 1
      [1, 26, 19],
      [1, 26, 16],
      [1, 26, 13],
      [1, 26, 9],

      // 2
      [1, 44, 34],
      [1, 44, 28],
      [1, 44, 22],
      [1, 44, 16],

      // 3
      [1, 70, 55],
      [1, 70, 44],
      [2, 35, 17],
      [2, 35, 13],

      // 4
      [1, 100, 80],
      [2, 50, 32],
      [2, 50, 24],
      [4, 25, 9],

      // 5
      [1, 134, 108],
      [2, 67, 43],
      [2, 33, 15, 2, 34, 16],
      [2, 33, 11, 2, 34, 12],

      // 6
      [2, 86, 68],
      [4, 43, 27],
      [4, 43, 19],
      [4, 43, 15],

      // 7
      [2, 98, 78],
      [4, 49, 31],
      [2, 32, 14, 4, 33, 15],
      [4, 39, 13, 1, 40, 14],

      // 8
      [2, 121, 97],
      [2, 60, 38, 2, 61, 39],
      [4, 40, 18, 2, 41, 19],
      [4, 40, 14, 2, 41, 15],

      // 9
      [2, 146, 116],
      [3, 58, 36, 2, 59, 37],
      [4, 36, 16, 4, 37, 17],
      [4, 36, 12, 4, 37, 13],

      // 10
      [2, 86, 68, 2, 87, 69],
      [4, 69, 43, 1, 70, 44],
      [6, 43, 19, 2, 44, 20],
      [6, 43, 15, 2, 44, 16],

      // 11
      [4, 101, 81],
      [1, 80, 50, 4, 81, 51],
      [4, 50, 22, 4, 51, 23],
      [3, 36, 12, 8, 37, 13],

      // 12
      [2, 116, 92, 2, 117, 93],
      [6, 58, 36, 2, 59, 37],
      [4, 46, 20, 6, 47, 21],
      [7, 42, 14, 4, 43, 15],

      // 13
      [4, 133, 107],
      [8, 59, 37, 1, 60, 38],
      [8, 44, 20, 4, 45, 21],
      [12, 33, 11, 4, 34, 12],

      // 14
      [3, 145, 115, 1, 146, 116],
      [4, 64, 40, 5, 65, 41],
      [11, 36, 16, 5, 37, 17],
      [11, 36, 12, 5, 37, 13],

      // 15
      [5, 109, 87, 1, 110, 88],
      [5, 65, 41, 5, 66, 42],
      [5, 54, 24, 7, 55, 25],
      [11, 36, 12, 7, 37, 13],

      // 16
      [5, 122, 98, 1, 123, 99],
      [7, 73, 45, 3, 74, 46],
      [15, 43, 19, 2, 44, 20],
      [3, 45, 15, 13, 46, 16],

      // 17
      [1, 135, 107, 5, 136, 108],
      [10, 74, 46, 1, 75, 47],
      [1, 50, 22, 15, 51, 23],
      [2, 42, 14, 17, 43, 15],

      // 18
      [5, 150, 120, 1, 151, 121],
      [9, 69, 43, 4, 70, 44],
      [17, 50, 22, 1, 51, 23],
      [2, 42, 14, 19, 43, 15],

      // 19
      [3, 141, 113, 4, 142, 114],
      [3, 70, 44, 11, 71, 45],
      [17, 47, 21, 4, 48, 22],
      [9, 39, 13, 16, 40, 14],

      // 20
      [3, 135, 107, 5, 136, 108],
      [3, 67, 41, 13, 68, 42],
      [15, 54, 24, 5, 55, 25],
      [15, 43, 15, 10, 44, 16],

      // 21
      [4, 144, 116, 4, 145, 117],
      [17, 68, 42],
      [17, 50, 22, 6, 51, 23],
      [19, 46, 16, 6, 47, 17],

      // 22
      [2, 139, 111, 7, 140, 112],
      [17, 74, 46],
      [7, 54, 24, 16, 55, 25],
      [34, 37, 13],

      // 23
      [4, 151, 121, 5, 152, 122],
      [4, 75, 47, 14, 76, 48],
      [11, 54, 24, 14, 55, 25],
      [16, 45, 15, 14, 46, 16],

      // 24
      [6, 147, 117, 4, 148, 118],
      [6, 73, 45, 14, 74, 46],
      [11, 54, 24, 16, 55, 25],
      [30, 46, 16, 2, 47, 17],

      // 25
      [8, 132, 106, 4, 133, 107],
      [8, 75, 47, 13, 76, 48],
      [7, 54, 24, 22, 55, 25],
      [22, 45, 15, 13, 46, 16],

      // 26
      [10, 142, 114, 2, 143, 115],
      [19, 74, 46, 4, 75, 47],
      [28, 50, 22, 6, 51, 23],
      [33, 46, 16, 4, 47, 17],

      // 27
      [8, 152, 122, 4, 153, 123],
      [22, 73, 45, 3, 74, 46],
      [8, 53, 23, 26, 54, 24],
      [12, 45, 15, 28, 46, 16],

      // 28
      [3, 147, 117, 10, 148, 118],
      [3, 73, 45, 23, 74, 46],
      [4, 54, 24, 31, 55, 25],
      [11, 45, 15, 31, 46, 16],

      // 29
      [7, 146, 116, 7, 147, 117],
      [21, 73, 45, 7, 74, 46],
      [1, 53, 23, 37, 54, 24],
      [19, 45, 15, 26, 46, 16],

      // 30
      [5, 145, 115, 10, 146, 116],
      [19, 75, 47, 10, 76, 48],
      [15, 54, 24, 25, 55, 25],
      [23, 45, 15, 25, 46, 16],

      // 31
      [13, 145, 115, 3, 146, 116],
      [2, 74, 46, 29, 75, 47],
      [42, 54, 24, 1, 55, 25],
      [23, 45, 15, 28, 46, 16],

      // 32
      [17, 145, 115],
      [10, 74, 46, 23, 75, 47],
      [10, 54, 24, 35, 55, 25],
      [19, 45, 15, 35, 46, 16],

      // 33
      [17, 145, 115, 1, 146, 116],
      [14, 74, 46, 21, 75, 47],
      [29, 54, 24, 19, 55, 25],
      [11, 45, 15, 46, 46, 16],

      // 34
      [13, 145, 115, 6, 146, 116],
      [14, 74, 46, 23, 75, 47],
      [44, 54, 24, 7, 55, 25],
      [59, 46, 16, 1, 47, 17],

      // 35
      [12, 151, 121, 7, 152, 122],
      [12, 75, 47, 26, 76, 48],
      [39, 54, 24, 14, 55, 25],
      [22, 45, 15, 41, 46, 16],

      // 36
      [6, 151, 121, 14, 152, 122],
      [6, 75, 47, 34, 76, 48],
      [46, 54, 24, 10, 55, 25],
      [2, 45, 15, 64, 46, 16],

      // 37
      [17, 152, 122, 4, 153, 123],
      [29, 74, 46, 14, 75, 47],
      [49, 54, 24, 10, 55, 25],
      [24, 45, 15, 46, 46, 16],

      // 38
      [4, 152, 122, 18, 153, 123],
      [13, 74, 46, 32, 75, 47],
      [48, 54, 24, 14, 55, 25],
      [42, 45, 15, 32, 46, 16],

      // 39
      [20, 147, 117, 4, 148, 118],
      [40, 75, 47, 7, 76, 48],
      [43, 54, 24, 22, 55, 25],
      [10, 45, 15, 67, 46, 16],

      // 40
      [19, 148, 118, 6, 149, 119],
      [18, 75, 47, 31, 76, 48],
      [34, 54, 24, 34, 55, 25],
      [20, 45, 15, 61, 46, 16]
    ];

    var qrRSBlock = function(totalCount, dataCount) {
      var _this = {};
      _this.totalCount = totalCount;
      _this.dataCount = dataCount;
      return _this;
    };

    var _this = {};

    var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {

      switch(errorCorrectionLevel) {
      case QRErrorCorrectionLevel.L :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
      case QRErrorCorrectionLevel.M :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
      case QRErrorCorrectionLevel.Q :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
      case QRErrorCorrectionLevel.H :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
      default :
        return undefined;
      }
    };

    _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {

      var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);

      if (typeof rsBlock == 'undefined') {
        throw 'bad rs block @ typeNumber:' + typeNumber +
            '/errorCorrectionLevel:' + errorCorrectionLevel;
      }

      var length = rsBlock.length / 3;

      var list = [];

      for (var i = 0; i < length; i += 1) {

        var count = rsBlock[i * 3 + 0];
        var totalCount = rsBlock[i * 3 + 1];
        var dataCount = rsBlock[i * 3 + 2];

        for (var j = 0; j < count; j += 1) {
          list.push(qrRSBlock(totalCount, dataCount) );
        }
      }

      return list;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrBitBuffer
  //---------------------------------------------------------------------

  var qrBitBuffer = function() {

    var _buffer = [];
    var _length = 0;

    var _this = {};

    _this.getBuffer = function() {
      return _buffer;
    };

    _this.getAt = function(index) {
      var bufIndex = Math.floor(index / 8);
      return ( (_buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
    };

    _this.put = function(num, length) {
      for (var i = 0; i < length; i += 1) {
        _this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
      }
    };

    _this.getLengthInBits = function() {
      return _length;
    };

    _this.putBit = function(bit) {

      var bufIndex = Math.floor(_length / 8);
      if (_buffer.length <= bufIndex) {
        _buffer.push(0);
      }

      if (bit) {
        _buffer[bufIndex] |= (0x80 >>> (_length % 8) );
      }

      _length += 1;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrNumber
  //---------------------------------------------------------------------

  var qrNumber = function(data) {

    var _mode = QRMode.MODE_NUMBER;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var data = _data;

      var i = 0;

      while (i + 2 < data.length) {
        buffer.put(strToNum(data.substring(i, i + 3) ), 10);
        i += 3;
      }

      if (i < data.length) {
        if (data.length - i == 1) {
          buffer.put(strToNum(data.substring(i, i + 1) ), 4);
        } else if (data.length - i == 2) {
          buffer.put(strToNum(data.substring(i, i + 2) ), 7);
        }
      }
    };

    var strToNum = function(s) {
      var num = 0;
      for (var i = 0; i < s.length; i += 1) {
        num = num * 10 + chatToNum(s.charAt(i) );
      }
      return num;
    };

    var chatToNum = function(c) {
      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      }
      throw 'illegal char :' + c;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrAlphaNum
  //---------------------------------------------------------------------

  var qrAlphaNum = function(data) {

    var _mode = QRMode.MODE_ALPHA_NUM;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var s = _data;

      var i = 0;

      while (i + 1 < s.length) {
        buffer.put(
          getCode(s.charAt(i) ) * 45 +
          getCode(s.charAt(i + 1) ), 11);
        i += 2;
      }

      if (i < s.length) {
        buffer.put(getCode(s.charAt(i) ), 6);
      }
    };

    var getCode = function(c) {

      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      } else if ('A' <= c && c <= 'Z') {
        return c.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
      } else {
        switch (c) {
        case ' ' : return 36;
        case '$' : return 37;
        case '%' : return 38;
        case '*' : return 39;
        case '+' : return 40;
        case '-' : return 41;
        case '.' : return 42;
        case '/' : return 43;
        case ':' : return 44;
        default :
          throw 'illegal char :' + c;
        }
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qr8BitByte
  //---------------------------------------------------------------------

  var qr8BitByte = function(data) {

    var _mode = QRMode.MODE_8BIT_BYTE;
    var _data = data;
    var _bytes = qrcode.stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _bytes.length;
    };

    _this.write = function(buffer) {
      for (var i = 0; i < _bytes.length; i += 1) {
        buffer.put(_bytes[i], 8);
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrKanji
  //---------------------------------------------------------------------

  var qrKanji = function(data) {

    var _mode = QRMode.MODE_KANJI;
    var _data = data;

    var stringToBytes = qrcode.stringToBytesFuncs['SJIS'];
    if (!stringToBytes) {
      throw 'sjis not supported.';
    }
    !function(c, code) {
      // self test for sjis support.
      var test = stringToBytes(c);
      if (test.length != 2 || ( (test[0] << 8) | test[1]) != code) {
        throw 'sjis not supported.';
      }
    }('\u53cb', 0x9746);

    var _bytes = stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return ~~(_bytes.length / 2);
    };

    _this.write = function(buffer) {

      var data = _bytes;

      var i = 0;

      while (i + 1 < data.length) {

        var c = ( (0xff & data[i]) << 8) | (0xff & data[i + 1]);

        if (0x8140 <= c && c <= 0x9FFC) {
          c -= 0x8140;
        } else if (0xE040 <= c && c <= 0xEBBF) {
          c -= 0xC140;
        } else {
          throw 'illegal char at ' + (i + 1) + '/' + c;
        }

        c = ( (c >>> 8) & 0xff) * 0xC0 + (c & 0xff);

        buffer.put(c, 13);

        i += 2;
      }

      if (i < data.length) {
        throw 'illegal char at ' + (i + 1);
      }
    };

    return _this;
  };

  //=====================================================================
  // GIF Support etc.
  //

  //---------------------------------------------------------------------
  // byteArrayOutputStream
  //---------------------------------------------------------------------

  var byteArrayOutputStream = function() {

    var _bytes = [];

    var _this = {};

    _this.writeByte = function(b) {
      _bytes.push(b & 0xff);
    };

    _this.writeShort = function(i) {
      _this.writeByte(i);
      _this.writeByte(i >>> 8);
    };

    _this.writeBytes = function(b, off, len) {
      off = off || 0;
      len = len || b.length;
      for (var i = 0; i < len; i += 1) {
        _this.writeByte(b[i + off]);
      }
    };

    _this.writeString = function(s) {
      for (var i = 0; i < s.length; i += 1) {
        _this.writeByte(s.charCodeAt(i) );
      }
    };

    _this.toByteArray = function() {
      return _bytes;
    };

    _this.toString = function() {
      var s = '';
      s += '[';
      for (var i = 0; i < _bytes.length; i += 1) {
        if (i > 0) {
          s += ',';
        }
        s += _bytes[i];
      }
      s += ']';
      return s;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64EncodeOutputStream
  //---------------------------------------------------------------------

  var base64EncodeOutputStream = function() {

    var _buffer = 0;
    var _buflen = 0;
    var _length = 0;
    var _base64 = '';

    var _this = {};

    var writeEncoded = function(b) {
      _base64 += String.fromCharCode(encode(b & 0x3f) );
    };

    var encode = function(n) {
      if (n < 0) {
        // error.
      } else if (n < 26) {
        return 0x41 + n;
      } else if (n < 52) {
        return 0x61 + (n - 26);
      } else if (n < 62) {
        return 0x30 + (n - 52);
      } else if (n == 62) {
        return 0x2b;
      } else if (n == 63) {
        return 0x2f;
      }
      throw 'n:' + n;
    };

    _this.writeByte = function(n) {

      _buffer = (_buffer << 8) | (n & 0xff);
      _buflen += 8;
      _length += 1;

      while (_buflen >= 6) {
        writeEncoded(_buffer >>> (_buflen - 6) );
        _buflen -= 6;
      }
    };

    _this.flush = function() {

      if (_buflen > 0) {
        writeEncoded(_buffer << (6 - _buflen) );
        _buffer = 0;
        _buflen = 0;
      }

      if (_length % 3 != 0) {
        // padding
        var padlen = 3 - _length % 3;
        for (var i = 0; i < padlen; i += 1) {
          _base64 += '=';
        }
      }
    };

    _this.toString = function() {
      return _base64;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64DecodeInputStream
  //---------------------------------------------------------------------

  var base64DecodeInputStream = function(str) {

    var _str = str;
    var _pos = 0;
    var _buffer = 0;
    var _buflen = 0;

    var _this = {};

    _this.read = function() {

      while (_buflen < 8) {

        if (_pos >= _str.length) {
          if (_buflen == 0) {
            return -1;
          }
          throw 'unexpected end of file./' + _buflen;
        }

        var c = _str.charAt(_pos);
        _pos += 1;

        if (c == '=') {
          _buflen = 0;
          return -1;
        } else if (c.match(/^\s$/) ) {
          // ignore if whitespace.
          continue;
        }

        _buffer = (_buffer << 6) | decode(c.charCodeAt(0) );
        _buflen += 6;
      }

      var n = (_buffer >>> (_buflen - 8) ) & 0xff;
      _buflen -= 8;
      return n;
    };

    var decode = function(c) {
      if (0x41 <= c && c <= 0x5a) {
        return c - 0x41;
      } else if (0x61 <= c && c <= 0x7a) {
        return c - 0x61 + 26;
      } else if (0x30 <= c && c <= 0x39) {
        return c - 0x30 + 52;
      } else if (c == 0x2b) {
        return 62;
      } else if (c == 0x2f) {
        return 63;
      } else {
        throw 'c:' + c;
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // gifImage (B/W)
  //---------------------------------------------------------------------

  var gifImage = function(width, height) {

    var _width = width;
    var _height = height;
    var _data = new Array(width * height);

    var _this = {};

    _this.setPixel = function(x, y, pixel) {
      _data[y * _width + x] = pixel;
    };

    _this.write = function(out) {

      //---------------------------------
      // GIF Signature

      out.writeString('GIF87a');

      //---------------------------------
      // Screen Descriptor

      out.writeShort(_width);
      out.writeShort(_height);

      out.writeByte(0x80); // 2bit
      out.writeByte(0);
      out.writeByte(0);

      //---------------------------------
      // Global Color Map

      // black
      out.writeByte(0x00);
      out.writeByte(0x00);
      out.writeByte(0x00);

      // white
      out.writeByte(0xff);
      out.writeByte(0xff);
      out.writeByte(0xff);

      //---------------------------------
      // Image Descriptor

      out.writeString(',');
      out.writeShort(0);
      out.writeShort(0);
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(0);

      //---------------------------------
      // Local Color Map

      //---------------------------------
      // Raster Data

      var lzwMinCodeSize = 2;
      var raster = getLZWRaster(lzwMinCodeSize);

      out.writeByte(lzwMinCodeSize);

      var offset = 0;

      while (raster.length - offset > 255) {
        out.writeByte(255);
        out.writeBytes(raster, offset, 255);
        offset += 255;
      }

      out.writeByte(raster.length - offset);
      out.writeBytes(raster, offset, raster.length - offset);
      out.writeByte(0x00);

      //---------------------------------
      // GIF Terminator
      out.writeString(';');
    };

    var bitOutputStream = function(out) {

      var _out = out;
      var _bitLength = 0;
      var _bitBuffer = 0;

      var _this = {};

      _this.write = function(data, length) {

        if ( (data >>> length) != 0) {
          throw 'length over';
        }

        while (_bitLength + length >= 8) {
          _out.writeByte(0xff & ( (data << _bitLength) | _bitBuffer) );
          length -= (8 - _bitLength);
          data >>>= (8 - _bitLength);
          _bitBuffer = 0;
          _bitLength = 0;
        }

        _bitBuffer = (data << _bitLength) | _bitBuffer;
        _bitLength = _bitLength + length;
      };

      _this.flush = function() {
        if (_bitLength > 0) {
          _out.writeByte(_bitBuffer);
        }
      };

      return _this;
    };

    var getLZWRaster = function(lzwMinCodeSize) {

      var clearCode = 1 << lzwMinCodeSize;
      var endCode = (1 << lzwMinCodeSize) + 1;
      var bitLength = lzwMinCodeSize + 1;

      // Setup LZWTable
      var table = lzwTable();

      for (var i = 0; i < clearCode; i += 1) {
        table.add(String.fromCharCode(i) );
      }
      table.add(String.fromCharCode(clearCode) );
      table.add(String.fromCharCode(endCode) );

      var byteOut = byteArrayOutputStream();
      var bitOut = bitOutputStream(byteOut);

      // clear code
      bitOut.write(clearCode, bitLength);

      var dataIndex = 0;

      var s = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;

      while (dataIndex < _data.length) {

        var c = String.fromCharCode(_data[dataIndex]);
        dataIndex += 1;

        if (table.contains(s + c) ) {

          s = s + c;

        } else {

          bitOut.write(table.indexOf(s), bitLength);

          if (table.size() < 0xfff) {

            if (table.size() == (1 << bitLength) ) {
              bitLength += 1;
            }

            table.add(s + c);
          }

          s = c;
        }
      }

      bitOut.write(table.indexOf(s), bitLength);

      // end code
      bitOut.write(endCode, bitLength);

      bitOut.flush();

      return byteOut.toByteArray();
    };

    var lzwTable = function() {

      var _map = {};
      var _size = 0;

      var _this = {};

      _this.add = function(key) {
        if (_this.contains(key) ) {
          throw 'dup key:' + key;
        }
        _map[key] = _size;
        _size += 1;
      };

      _this.size = function() {
        return _size;
      };

      _this.indexOf = function(key) {
        return _map[key];
      };

      _this.contains = function(key) {
        return typeof _map[key] != 'undefined';
      };

      return _this;
    };

    return _this;
  };

  var createDataURL = function(width, height, getPixel) {
    var gif = gifImage(width, height);
    for (var y = 0; y < height; y += 1) {
      for (var x = 0; x < width; x += 1) {
        gif.setPixel(x, y, getPixel(x, y) );
      }
    }

    var b = byteArrayOutputStream();
    gif.write(b);

    var base64 = base64EncodeOutputStream();
    var bytes = b.toByteArray();
    for (var i = 0; i < bytes.length; i += 1) {
      base64.writeByte(bytes[i]);
    }
    base64.flush();

    return 'data:image/gif;base64,' + base64;
  };

  //---------------------------------------------------------------------
  // returns qrcode function.

  return qrcode;
}();

// multibyte support
!function() {

  qrcode.stringToBytesFuncs['UTF-8'] = function(s) {
    // http://stackoverflow.com/questions/18729405/how-to-convert-utf8-string-to-byte-array
    function toUTF8Array(str) {
      var utf8 = [];
      for (var i=0; i < str.length; i++) {
        var charcode = str.charCodeAt(i);
        if (charcode < 0x80) utf8.push(charcode);
        else if (charcode < 0x800) {
          utf8.push(0xc0 | (charcode >> 6),
              0x80 | (charcode & 0x3f));
        }
        else if (charcode < 0xd800 || charcode >= 0xe000) {
          utf8.push(0xe0 | (charcode >> 12),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
        // surrogate pair
        else {
          i++;
          // UTF-16 encodes 0x10000-0x10FFFF by
          // subtracting 0x10000 and splitting the
          // 20 bits of 0x0-0xFFFFF into two halves
          charcode = 0x10000 + (((charcode & 0x3ff)<<10)
            | (str.charCodeAt(i) & 0x3ff));
          utf8.push(0xf0 | (charcode >>18),
              0x80 | ((charcode>>12) & 0x3f),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
      }
      return utf8;
    }
    return toUTF8Array(s);
  };

}();

(function (factory) {
  if (typeof define === 'function' && define.amd) {
      define([], factory);
  } else if (typeof exports === 'object') {
      module.exports = factory();
  }
}(function () {
    return qrcode;
}));
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

  /* ---------- YAML 迷你解析 / 输出（够用就行） ---------- */
  function yamlParse(text) {
    const items = [];
    text.replace(/\t/g, '  ').split(/\r?\n/).forEach(line => {
      if (!line.trim() || /^\s*#/.test(line)) return;
      const indent = line.match(/^ */)[0].length;
      items.push({ indent, text: line.trim() });
    });
    let i = 0;

    function scalar(v) {
      v = v.trim();
      if (/^".*"$/.test(v) || /^'.*'$/.test(v)) return v.slice(1, -1).replace(/\\n/g, '\n');
      if (v === 'true' || v === 'yes') return true;
      if (v === 'false' || v === 'no') return false;
      if (v === 'null' || v === '~' || v === '') return null;
      if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
      if (/^\[.*\]$/.test(v)) {
        const inner = v.slice(1, -1).trim();
        return inner ? inner.split(',').map(x => scalar(x)) : [];
      }
      if (/^\{.*\}$/.test(v)) {
        const obj = {};
        v.slice(1, -1).split(',').forEach(kv => {
          const p = kv.split(':');
          if (p.length >= 2) obj[p[0].trim().replace(/^["']|["']$/g, '')] = scalar(p.slice(1).join(':'));
        });
        return obj;
      }
      return v;
    }

    function block(indent) {
      if (!items[i] || items[i].indent < indent) return null;
      if (items[i].text.startsWith('- ') || items[i].text === '-') {
        const arr = [];
        while (items[i] && items[i].indent === indent && (items[i].text.startsWith('- ') || items[i].text === '-')) {
          const rest = items[i].text.replace(/^-\s?/, '');
          if (!rest) {
            i++;
            arr.push(items[i] && items[i].indent > indent ? block(items[i].indent) : null);
          } else if (/^[^:]+:\s*/.test(rest) || /:$/.test(rest)) {
            items[i] = { indent: indent + 2, text: rest };
            arr.push(block(indent + 2));
          } else {
            arr.push(scalar(rest));
            i++;
          }
        }
        return arr;
      }
      const obj = {};
      while (items[i] && items[i].indent === indent) {
        const m = items[i].text.match(/^("[^"]+"|'[^']+'|[^:]+):\s?(.*)$/);
        if (!m) { i++; continue; }
        const key = m[1].replace(/^["']|["']$/g, '').trim();
        const val = m[2];
        i++;
        if (val === '' || val === '|' || val === '>') {
          if (val === '' ) obj[key] = (items[i] && items[i].indent > indent) ? block(items[i].indent) : null;
          else {
            const parts = [];
            while (items[i] && items[i].indent > indent) { parts.push(items[i].text); i++; }
            obj[key] = parts.join(val === '|' ? '\n' : ' ');
          }
        } else obj[key] = scalar(val);
      }
      return obj;
    }
    return block(items.length ? items[0].indent : 0);
  }

  function yamlDump(v, ind) {
    ind = ind || 0;
    const pad = '  '.repeat(ind);
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    if (typeof v === 'string') {
      if (v === '' || /[:#\-\n{}[\]]/.test(v) || /^\s|\s$/.test(v)) return JSON.stringify(v);
      return v;
    }
    if (Array.isArray(v)) {
      if (!v.length) return '[]';
      return '\n' + v.map(x => {
        const d = yamlDump(x, ind + 1);
        return pad + '- ' + d.replace(/^\n\s{2}/, '');
      }).join('\n');
    }
    if (typeof v === 'object') {
      const keys = Object.keys(v);
      if (!keys.length) return '{}';
      return '\n' + keys.map(k => {
        const d = yamlDump(v[k], ind + 1);
        return pad + k + ':' + (d.startsWith('\n') ? d : ' ' + d);
      }).join('\n');
    }
    return String(v);
  }

  /* ---------- TOML 迷你解析 / 输出 ---------- */
  function tomlParse(text) {
    const root = {};
    let cur = root;
    text.split(/\r?\n/).forEach(raw => {
      const line = raw.replace(/\s+#.*$/, '').trim();
      if (!line) return;
      const sec = line.match(/^\[([^\]]+)\]$/);
      if (sec) {
        cur = root;
        sec[1].split('.').forEach(p => {
          p = p.trim().replace(/^["']|["']$/g, '');
          if (!cur[p]) cur[p] = {};
          cur = cur[p];
        });
        return;
      }
      const kv = line.match(/^("[^"]+"|'[^']+'|[^=]+)\s*=\s*(.+)$/);
      if (!kv) return;
      const key = kv[1].trim().replace(/^["']|["']$/g, '');
      let val = kv[2].trim();
      if (/^".*"$/.test(val)) val = val.slice(1, -1).replace(/\\n/g, '\n').replace(/\\"/g, '"');
      else if (val === 'true' || val === 'false') val = val === 'true';
      else if (/^-?\d+$/.test(val)) val = parseInt(val, 10);
      else if (/^-?\d+\.\d+$/.test(val)) val = parseFloat(val);
      else if (/^\[.*\]$/.test(val)) {
        const inner = val.slice(1, -1).trim();
        val = inner ? inner.split(',').map(x => x.trim().replace(/^"|"$/g, '')) : [];
      }
      cur[key] = val;
    });
    return root;
  }

  function tomlDump(obj) {
    const scalars = [];
    const tables = [];
    Object.keys(obj).forEach(k => {
      const v = obj[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) tables.push(k);
      else scalars.push(k);
    });
    let out = scalars.map(k => {
      const v = obj[k];
      if (typeof v === 'string') return k + ' = "' + v.replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"';
      if (Array.isArray(v)) return k + ' = [' + v.map(x => typeof x === 'string' ? '"' + x + '"' : x).join(', ') + ']';
      return k + ' = ' + v;
    }).join('\n');
    tables.forEach(k => {
      const body = tomlDump(obj[k]).split('\n').map(l => l ? '  ' + l : l).join('\n');
      out += (out ? '\n\n' : '') + '[' + k + ']\n' + body;
    });
    return out.trim();
  }

  /* ---------- CSV ---------- */
  function csvParse(text) {
    const rows = [];
    let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') q = false;
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c === '\r') {}
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(c => c.trim() !== ''));
  }
  function csvDump(rows) {
    return rows.map(r => r.map(c => {
      const s = c == null ? '' : String(c);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(',')).join('\n');
  }

  /* ---------- XML ---------- */
  function xmlFormat(text, indentUnit) {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('XML 语法有错，没法格式化');
    const unit = indentUnit || '  ';
    function walk(node, depth) {
      const pad = unit.repeat(depth);
      const kids = [...node.childNodes].filter(n => n.nodeType !== 3 || n.textContent.trim());
      const attrs = [...node.attributes].map(a => ' ' + a.name + '="' + a.value + '"').join('');
      if (!kids.length) return pad + '<' + node.tagName + attrs + '/>';
      if (kids.length === 1 && kids[0].nodeType === 3) {
        return pad + '<' + node.tagName + attrs + '>' + kids[0].textContent.trim() + '</' + node.tagName + '>';
      }
      return pad + '<' + node.tagName + attrs + '>\n' + kids.map(k => k.nodeType === 3 ? unit.repeat(depth + 1) + k.textContent.trim() : walk(k, depth + 1)).join('\n') + '\n' + pad + '</' + node.tagName + '>';
    }
    return [...doc.childNodes].filter(n => n.nodeType === 1).map(n => walk(n, 0)).join('\n');
  }

  function xmlToJson(node) {
    const obj = {};
    if (node.attributes.length) [...node.attributes].forEach(a => { obj['@' + a.name] = a.value; });
    const kids = [...node.childNodes].filter(n => n.nodeType === 1);
    const text = [...node.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join('');
    if (!kids.length) {
      if (text) return Object.keys(obj).length ? Object.assign(obj, { '#text': text }) : text;
      return Object.keys(obj).length ? obj : '';
    }
    const groups = {};
    kids.forEach(k => { (groups[k.tagName] = groups[k.tagName] || []).push(xmlToJson(k)); });
    Object.keys(groups).forEach(k => {
      obj[k] = groups[k].length === 1 ? groups[k][0] : groups[k];
    });
    return obj;
  }

  /* ---------- Markdown 迷你转换 ---------- */
  function mdToHtml(md) {
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    let html = esc(md);
    html = html.replace(/```([\s\S]*?)```/g, (m, code) => '<pre><code>' + code.trim() + '</code></pre>');
    html = html.replace(/^###### (.*)$/gm, '<h6>$1</h6>')
      .replace(/^##### (.*)$/gm, '<h5>$1</h5>')
      .replace(/^#### (.*)$/gm, '<h4>$1</h4>')
      .replace(/^### (.*)$/gm, '<h3>$1</h3>')
      .replace(/^## (.*)$/gm, '<h2>$1</h2>')
      .replace(/^# (.*)$/gm, '<h1>$1</h1>');
    html = html.replace(/^&gt; (.*)$/gm, '<blockquote>$1</blockquote>');
    html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img alt="$1" src="$2">');
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
    html = html.replace(/^(\s*)[-*] (.*)$/gm, '$1<li>$2</li>');
    html = html.replace(/(<li>[\s\S]*?<\/li>)(?!\s*<li>)/g, '<ul>$1</ul>');
    html = html.split(/\n{2,}/).map(b => {
      const t = b.trim();
      if (!t || /^<(h\d|ul|pre|blockquote)/.test(t)) return t;
      return '<p>' + t.replace(/\n/g, '<br>') + '</p>';
    }).join('\n');
    return html;
  }

  function htmlToMd(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    function walk(node) {
      if (node.nodeType === 3) return node.textContent;
      if (node.nodeType !== 1) return '';
      const inner = [...node.childNodes].map(walk).join('');
      switch (node.tagName) {
        case 'H1': return '\n# ' + inner + '\n';
        case 'H2': return '\n## ' + inner + '\n';
        case 'H3': return '\n### ' + inner + '\n';
        case 'H4': return '\n#### ' + inner + '\n';
        case 'STRONG': case 'B': return '**' + inner + '**';
        case 'EM': case 'I': return '*' + inner + '*';
        case 'CODE': return '`' + inner + '`';
        case 'PRE': return '\n```\n' + inner.trim() + '\n```\n';
        case 'A': return '[' + inner + '](' + node.getAttribute('href') + ')';
        case 'IMG': return '![' + (node.getAttribute('alt') || '') + '](' + node.getAttribute('src') + ')';
        case 'LI': return '\n- ' + inner.trim();
        case 'BR': return '  \n';
        case 'P': case 'DIV': return '\n' + inner + '\n';
        case 'BLOCKQUOTE': return '\n> ' + inner.trim() + '\n';
        default: return inner;
      }
    }
    return walk(doc.body).replace(/\n{3,}/g, '\n\n').trim();
  }

  /* ---------- SQL 粗格式化 ---------- */
  function sqlFormat(sql) {
    const KEY = ['select', 'from', 'where', 'and', 'or', 'left join', 'right join', 'inner join', 'join',
      'group by', 'order by', 'having', 'limit', 'offset', 'union', 'insert into', 'update', 'delete from', 'values', 'set'];
    let s = sql.replace(/\s+/g, ' ').trim();
    KEY.forEach(k => {
      const re = new RegExp('\\b' + k.replace(/ /g, '\\s+') + '\\b', 'gi');
      s = s.replace(re, '\n' + k.toUpperCase());
    });
    s = s.replace(/\n\s*\n/g, '\n').replace(/^\n/, '');
    s = s.replace(/,\s*/g, ',\n  ');
    return s;
  }

  /* ---------- Cron 说明 ---------- */
  function describeCron(expr) {
    const parts = expr.trim().split(/\s+/);
    if (parts.length < 5) throw new Error('至少要 5 段：分 时 日 月 周');
    const [min, hour, dom, mon, dow] = parts;
    const desc = (v, unit, names) => {
      if (v === '*') return '每' + unit;
      if (/^\*\/(\d+)$/.test(v)) return '每 ' + RegExp.$1 + unit;
      if (/^\d+(-\d+)?(,\d+(-\d+)?)*$/.test(v)) return '第 ' + v + ' ' + unit;
      return v;
    };
    const lines = [
      ['分钟', min, desc(min, '分钟')],
      ['小时', hour, desc(hour, '小时')],
      ['日', dom, dom === '*' ? '每天' : '每月第 ' + dom + ' 天'],
      ['月', mon, mon === '*' ? '每月' : mon + ' 月'],
      ['星期', dow, dow === '*' ? '每天' : '周 ' + dow]
    ];
    return lines;
  }

  function nextRuns(expr, count) {
    const parts = expr.trim().split(/\s+/);
    if (parts.length !== 5) return [];
    const [m, h, dom, mon, dow] = parts;
    const ok = (v, val) => {
      if (v === '*') return true;
      return v.split(',').some(seg => {
        if (/^\*\/(\d+)$/.test(seg)) return val % parseInt(RegExp.$1, 10) === 0;
        if (/^(\d+)-(\d+)$/.test(seg)) return val >= +RegExp.$1 && val <= +RegExp.$2;
        return parseInt(seg, 10) === val;
      });
    };
    const res = [];
    let t = new Date();
    t.setSeconds(0, 0);
    t = new Date(t.getTime() + 60000);
    for (let i = 0; i < 200000 && res.length < count; i++) {
      if (ok(m, t.getMinutes()) && ok(h, t.getHours()) && ok(dom, t.getDate()) &&
          ok(mon, t.getMonth() + 1) && ok(dow, t.getDay())) {
        res.push(new Date(t));
      }
      t = new Date(t.getTime() + 60000);
    }
    return res;
  }

  /* ---------- 公共：球面距离 / 球面面积 / 二进制下载 ---------- */
  const D2R = Math.PI / 180;
  const R_EARTH = 6378137;

  function havDist(lon1, lat1, lon2, lat2) {
    const dLat = (lat2 - lat1) * D2R, dLon = (lon2 - lon1) * D2R;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * D2R) * Math.cos(lat2 * D2R) * Math.sin(dLon / 2) ** 2;
    return 2 * R_EARTH * Math.asin(Math.min(1, Math.sqrt(a)));
  }

  function sphArea(pts) {
    let s = 0;
    for (let i = 0, n = pts.length; i < n; i++) {
      const j = (i + 1) % n;
      s += (pts[j].lon - pts[i].lon) * D2R * (2 + Math.sin(pts[i].lat * D2R) + Math.sin(pts[j].lat * D2R));
    }
    return Math.abs(s * R_EARTH * R_EARTH / 2);
  }

  function saveBlob(name, u8, mime) {
    const blob = u8 instanceof Blob ? u8 : new Blob([u8], { type: mime || 'application/octet-stream' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  /* ---------- KML / GPX ---------- */
  function coordsOf(node) {
    const nodes = node.getElementsByTagName('coordinates');
    if (!nodes.length) return [];
    return nodes[0].textContent.trim().split(/\s+/).filter(Boolean).map(tok => {
      const v = tok.split(',').map(Number);
      return { lon: v[0], lat: v[1], alt: isFinite(v[2]) ? v[2] : 0 };
    }).filter(p => isFinite(p.lon) && isFinite(p.lat));
  }

  function parseKML(txt) {
    const doc = new DOMParser().parseFromString(txt, 'text/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('XML 解析失败，可能不是完整的 KML');
    const feats = [];
    const pms = [...doc.getElementsByTagName('Placemark')];
    pms.forEach(pm => {
      const nm = (pm.getElementsByTagName('name')[0] || {}).textContent || '未命名';
      const polys = [...pm.getElementsByTagName('Polygon')];
      polys.forEach(pg => {
        const rings = [...pg.getElementsByTagName('LinearRing')].map(coordsOf).filter(r => r.length >= 3);
        if (rings.length) feats.push({ kind: 'polygon', name: nm, rings: rings });
      });
      [...pm.getElementsByTagName('LineString')].forEach(ln => {
        const pts = coordsOf(ln);
        if (pts.length) feats.push({ kind: 'line', name: nm, pts: pts });
      });
      [...pm.getElementsByTagName('Point')].forEach(pt => {
        const pts = coordsOf(pt);
        if (pts.length) feats.push({ kind: 'point', name: nm, pts: pts });
      });
    });
    /* 有 Track（gx:Track）也一起收：轨迹点写在 <gx:coord> 里，空格分隔 */
    [...doc.getElementsByTagName('Track')].forEach(tr => {
      const pts = [...tr.getElementsByTagName('coord')].map(c => {
        const v = c.textContent.trim().split(/\s+/).map(Number);
        return { lon: v[0], lat: v[1], alt: isFinite(v[2]) ? v[2] : 0 };
      }).filter(p => isFinite(p.lon));
      if (pts.length) feats.push({ kind: 'line', name: 'Track', pts: pts });
    });
    return feats;
  }

  function parseGPX(txt) {
    const doc = new DOMParser().parseFromString(txt, 'text/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('XML 解析失败，可能不是完整的 GPX');
    const pick = n => ({ lon: +n.getAttribute('lon'), lat: +n.getAttribute('lat'), alt: +(n.getElementsByTagName('ele')[0] || {}).textContent || 0 });
    const feats = [];
    [...doc.getElementsByTagName('wpt')].forEach(w => {
      const p = pick(w);
      if (isFinite(p.lon)) feats.push({ kind: 'point', name: (w.getElementsByTagName('name')[0] || {}).textContent || '航点', pts: [p] });
    });
    [...doc.getElementsByTagName('trk')].forEach(tk => {
      const pts = [...tk.getElementsByTagName('trkpt')].map(pick).filter(p => isFinite(p.lon));
      if (pts.length) feats.push({ kind: 'line', name: (tk.getElementsByTagName('name')[0] || {}).textContent || '轨迹', pts: pts });
    });
    [...doc.getElementsByTagName('rte')].forEach(rt => {
      const pts = [...rt.getElementsByTagName('rtept')].map(pick).filter(p => isFinite(p.lon));
      if (pts.length) feats.push({ kind: 'line', name: (rt.getElementsByTagName('name')[0] || {}).textContent || '路线', pts: pts });
    });
    return feats;
  }

  function featsPoints(feats) {
    const out = [];
    feats.forEach(f => {
      if (f.kind === 'polygon') f.rings.forEach((r, ri) => r.forEach((p, i) => out.push({ ...p, name: f.name + (ri ? '-内' + ri : '') + '-' + (i + 1) })));
      else f.pts.forEach((p, i) => out.push({ ...p, name: f.kind === 'point' ? f.name : f.name + '-' + (i + 1) }));
    });
    return out;
  }

  function kmlText(name, kind, pts) {
    const co = pts.map(p => p.lon + ',' + p.lat + ',' + (p.alt || 0)).join(' ');
    let geom = '<Point><coordinates>' + co + '</coordinates></Point>';
    if (kind === 'line') geom = '<LineString><tessellate>1</tessellate><coordinates>' + co + '</coordinates></LineString>';
    if (kind === 'polygon') geom = '<Polygon><outerBoundaryIs><LinearRing><coordinates>' + co + '</coordinates></LinearRing></outerBoundaryIs></Polygon>';
    return '<?xml version="1.0" encoding="UTF-8"?>\n'
      + '<kml xmlns="http://www.opengis.net/kml/2.2"><Document>\n'
      + '  <name>' + name + '</name>\n'
      + '  <Placemark><name>' + name + '</name>' + geom + '</Placemark>\n'
      + '</Document></kml>\n';
  }

  function gpxText(name, kind, pts) {
    const head = '<?xml version="1.0" encoding="UTF-8"?>\n'
      + '<gpx version="1.1" creator="小网页集工具箱" xmlns="http://www.topografix.com/GPX/1/1">\n';
    if (kind === 'point') {
      return head + pts.map(p => '  <wpt lat="' + p.lat + '" lon="' + p.lon + '"><ele>' + (p.alt || 0) + '</ele><name>' + (p.name || name) + '</name></wpt>').join('\n') + '\n</gpx>\n';
    }
    return head + '  <trk><name>' + name + '</name><trkseg>\n'
      + pts.map(p => '    <trkpt lat="' + p.lat + '" lon="' + p.lon + '"><ele>' + (p.alt || 0) + '</ele></trkpt>').join('\n')
      + '\n  </trkseg></trk>\n</gpx>\n';
  }

  function kmlUI(root) {
    const mode = selectField('做什么', [
      { value: 'in', label: '导入 KML / GPX，解析成坐标' },
      { value: 'out', label: '坐标 → 生成 KML / GPX' }
    ], 'in');

    /* --- 导入 --- */
    const src = area('KML / GPX 内容（粘进来，或点下面选文件）', '<?xml version="1.0"?><kml …', 8);
    const file = el('input');
    file.type = 'file';
    file.accept = '.kml,.gpx,.xml,text/xml,application/xml';
    const inBox = el('div');
    const txtOut = outArea('解析出的顶点（点名,经度,纬度,标高），可直接粘到「坐标面积与周长」或「坐标系互转」', 8);

    /* --- 生成 --- */
    const genIn = area('顶点（每行：点名,经度,纬度[,标高]）',
      'J1,116.391,39.907,45\nJ2,116.395,39.907,46\nJ3,116.395,39.910,47', 8);
    const fmtSel = selectField('格式', [{ value: 'kml', label: 'KML（Google Earth / 奥维）' }, { value: 'gpx', label: 'GPX（手簿 / 运动手表）' }], 'kml');
    const kindSel = selectField('几何类型', [{ value: 'point', label: '点' }, { value: 'line', label: '线' }, { value: 'polygon', label: '面（自动闭合）' }], 'point');
    const nameIn = textField('图层 / 要素名', '导出点', '导出点');
    const pre = outArea('文件预览', 8);
    const outBox = el('div');

    function runImport() {
      inBox.textContent = '';
      txtOut.ta.value = '';
      const t = src.ta.value.trim();
      if (!t) { inBox.append(note('把 KML / GPX 内容粘进来，或选个文件')); return; }
      let feats;
      try {
        feats = /<gpx[\s>]/i.test(t) ? parseGPX(t) : parseKML(t);
      } catch (e) { inBox.append(note('解析失败：' + e.message)); return; }
      if (!feats.length) { inBox.append(note('这个文件里没找到点 / 线 / 面要素（KML 的 Placemark、GPX 的 wpt/trk）')); return; }

      const rows = feats.map(f => {
        const pts = f.kind === 'polygon' ? f.rings[0] : f.pts;
        let len = '';
        if (f.kind === 'line') {
          let d = 0;
          for (let i = 1; i < pts.length; i++) d += havDist(pts[i - 1].lon, pts[i - 1].lat, pts[i].lon, pts[i].lat);
          len = d >= 1000 ? (d / 1000).toFixed(3) + ' km' : d.toFixed(1) + ' m';
        } else if (f.kind === 'polygon') {
          const a = sphArea(pts);
          len = a >= 1e6 ? (a / 1e6).toFixed(4) + ' km²' : a.toFixed(1) + ' m²';
        }
        return [f.kind === 'point' ? '点' : f.kind === 'line' ? '线' : '面' + (f.rings.length > 1 ? '（含 ' + (f.rings.length - 1) + ' 个内环）' : ''),
          f.name, String(f.kind === 'polygon' ? f.rings.reduce((a, r) => a + r.length, 0) : pts.length), len,
          pts[0] ? pts[0].lon + ', ' + pts[0].lat : ''];
      });
      inBox.append(table(['类型', '名称', '点数', '长度 / 面积', '首点经度, 纬度'], rows, [1, 4]));

      const all = featsPoints(feats);
      txtOut.ta.value = all.map(p => [p.name, p.lon.toFixed(7), p.lat.toFixed(7), (p.alt || 0)].join(',')).join('\n');
      inBox.append(note('共 ' + feats.length + ' 个要素、' + all.length + ' 个顶点。下面是解析出来的点，可以<strong>导出 CSV</strong>，或者<strong>接着生成 KML/GPX</strong>。'));
    }

    function runGen() {
      outBox.textContent = '';
      const pts = [];
      genIn.ta.value.split(/\r?\n/).forEach(line => {
        const s = line.trim();
        if (!s || s[0] === '#') return;
        const t = s.split(/[,\s\t]+/).filter(Boolean);
        const nm = t.length >= 4 ? t[0] : '';
        const v = (t.length >= 4 ? t.slice(1) : t).map(Number);
        if (v.length < 2 || !isFinite(v[0]) || !isFinite(v[1])) return;
        pts.push({ name: nm || nameIn.input.value || 'P' + (pts.length + 1), lon: v[0], lat: v[1], alt: isFinite(v[2]) ? v[2] : 0 });
      });
      if (!pts.length) { outBox.append(note('顶点框里还没有能识别的行（每行 经度,纬度[,标高]）')); return; }
      let list = pts;
      if (kindSel.sel.value === 'polygon' && pts.length >= 3) {
        const a = pts[0], b = pts[pts.length - 1];
        if (a.lon !== b.lon || a.lat !== b.lat) list = pts.concat([{ ...a }]);
      }
      const nm = nameIn.input.value || '导出';
      const txt = fmtSel.sel.value === 'kml' ? kmlText(nm, kindSel.sel.value, list) : gpxText(nm, kindSel.sel.value, list);
      pre.ta.value = txt;
    }

    const fileInfo = el('p', 'note');
    file.addEventListener('change', async () => {
      const f = file.files && file.files[0];
      if (!f) return;
      src.ta.value = await f.text();
      fileInfo.textContent = '已读入 ' + f.name + '（' + (f.size / 1024).toFixed(1) + ' KB）';
      runImport();
    });

    const csvBtn = btn('导出 CSV', () => {
      if (!txtOut.ta.value) return;
      const lines = ['点名,经度,纬度,标高'];
      txtOut.ta.value.split('\n').forEach(l => { if (l.trim()) lines.push(l); });
      TT.download('解析顶点.csv', '\ufeff' + lines.join('\r\n'), 'text/csv;charset=utf-8');
    }, 'ghost');

    const toGenBtn = btn('拿去做成 KML/GPX', () => {
      if (!txtOut.ta.value) return;
      genIn.ta.value = txtOut.ta.value;
      mode.sel.value = 'out';
      sync();
      runGen();
    }, 'ghost');

    const dlBtn = btn('下载文件', () => {
      if (!pre.ta.value) return;
      const isKml = fmtSel.sel.value === 'kml';
      TT.download((nameIn.input.value || '导出') + (isKml ? '.kml' : '.gpx'), pre.ta.value, isKml ? 'application/vnd.google-earth.kml+xml' : 'application/gpx+xml');
    }, 'primary');

    function sync() {
      const isIn = mode.sel.value === 'in';
      [src, inBox, txtOut, csvBtn, toGenBtn].forEach(n => { n.style.display = isIn ? '' : 'none'; });
      [genIn, fmtSel, kindSel, nameIn, pre, dlBtn].forEach(n => { n.style.display = isIn ? 'none' : ''; });
      file.parentNode.style.display = isIn ? '' : 'none';
      if (isIn) runImport(); else runGen();
    }
    mode.sel.addEventListener('change', sync);
    src.ta.addEventListener('input', runImport);
    genIn.ta.addEventListener('input', runGen);
    [fmtSel.sel, kindSel.sel].forEach(s => s.addEventListener('change', runGen));
    nameIn.input.addEventListener('input', runGen);

    const fileRow = row(file, fileInfo);
    root.append(mode, src, fileRow, btns(csvBtn, toGenBtn), inBox, txtOut,
      el('div', 'sep'), genIn, row(fmtSel, kindSel, nameIn), btns(dlBtn), pre, outBox);
    sync();
  }

  /* ---------- 图片压缩 / 缩放 / DPI ---------- */
  const CRC_TBL = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(u8) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < u8.length; i++) c = CRC_TBL[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  /* 往 PNG 里插 pHYs 块写 DPI（ppm = dpi / 0.0254，单位 1=米） */
  function pngWithDPI(u8, dpi) {
    const ppm = Math.round(dpi / 0.0254);
    const ihdrEnd = (() => {
      let p = 8;
      while (p < u8.length - 8) {
        const len = (u8[p] << 24 | u8[p + 1] << 16 | u8[p + 2] << 8 | u8[p + 3]) >>> 0;
        const type = String.fromCharCode(u8[p + 4], u8[p + 5], u8[p + 6], u8[p + 7]);
        if (type === 'IHDR') return p + 12 + len;
        p += 12 + len;
      }
      return -1;
    })();
    if (ihdrEnd < 0) return u8;
    const data = new Uint8Array(9);
    const dv = new DataView(data.buffer);
    dv.setUint32(0, ppm); dv.setUint32(4, ppm); data[8] = 1;
    const chunk = new Uint8Array(21);
    const cdv = new DataView(chunk.buffer);
    cdv.setUint32(0, 9);
    chunk.set([0x70, 0x48, 0x59, 0x73], 4);          /* pHYs */
    chunk.set(data, 8);
    const crcIn = new Uint8Array(4 + 9);
    crcIn.set([0x70, 0x48, 0x59, 0x73], 0);
    crcIn.set(data, 4);
    cdv.setUint32(17, crc32(crcIn));
    const out = new Uint8Array(u8.length + 21);
    out.set(u8.subarray(0, ihdrEnd), 0);
    out.set(chunk, ihdrEnd);
    out.set(u8.subarray(ihdrEnd), ihdrEnd + 21);
    return out;
  }

  /* 改 JPEG 的 JFIF 密度字段（units=1 表示英寸） */
  function jpegWithDPI(u8, dpi) {
    for (let i = 0; i < u8.length - 16; i++) {
      if (u8[i] === 0xFF && u8[i + 1] === 0xE0 && u8[i + 4] === 0x4A && u8[i + 5] === 0x46 && u8[i + 6] === 0x49 && u8[i + 7] === 0x46) {
        u8[i + 11] = 1;
        u8[i + 12] = dpi >> 8 & 255; u8[i + 13] = dpi & 255;
        u8[i + 14] = dpi >> 8 & 255; u8[i + 15] = dpi & 255;
        return u8;
      }
      if (u8[i] === 0xFF && u8[i + 1] === 0xDA) break;   /* 到扫描数据就别找了 */
    }
    return u8;
  }

  const kb = n => n >= 1048576 ? (n / 1048576).toFixed(2) + ' MB' : (n / 1024).toFixed(1) + ' KB';

  function imgResizeUI(root) {
    const pick = el('input');
    pick.type = 'file';
    pick.accept = 'image/*';
    pick.multiple = true;
    const mode = selectField('缩放到', [
      { value: 'long', label: '最长边不超过 N 像素' },
      { value: 'pct', label: '按百分比缩放' },
      { value: 'wh', label: '指定宽 × 高（不保持比例）' }
    ], 'long');
    const val = textField('像素 / 百分比', '1600', '1600', 'number');
    const wIn = textField('宽（像素）', '800', '800', 'number');
    const hIn = textField('高（像素）', '600', '600', 'number');
    const fmtSel = selectField('输出格式', [
      { value: 'keep', label: '跟随原图' },
      { value: 'jpeg', label: 'JPEG（照片首选）' },
      { value: 'webp', label: 'WebP（更小）' },
      { value: 'png', label: 'PNG（要透明时）' }
    ], 'keep');
    const qIn = textField('JPEG / WebP 质量（0.3–1）', '0.85', '0.85', 'number');
    const dpiIn = textField('写入 DPI（打印用，留空不改）', '300', '', 'number');
    const out = el('div');
    const info = el('p', 'note');
    let results = [];

    function targetSize(w, h) {
      const m = mode.sel.value;
      if (m === 'pct') {
        const k = Math.max(0.01, Math.min(10, (parseFloat(val.input.value) || 100) / 100));
        return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))];
      }
      if (m === 'wh') {
        return [Math.max(1, Math.round(parseFloat(wIn.input.value) || w)), Math.max(1, Math.round(parseFloat(hIn.input.value) || h))];
      }
      const n = parseFloat(val.input.value) || 1600;
      const k = Math.min(1, n / Math.max(w, h));
      return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))];
    }

    async function process() {
      const files = [...(pick.files || [])];
      results = [];
      out.textContent = '';
      if (!files.length) { info.textContent = '选几张图（可以多选，也可以直接把图拖到这个页面）'; return; }
      info.textContent = '正在处理 ' + files.length + ' 张…';
      for (const f of files) {
        if (!/^image\//.test(f.type)) continue;
        let bmp;
        try { bmp = await createImageBitmap(f); } catch (e) { out.append(note('「' + f.name + '」读不出来：' + e.message)); continue; }
        const [tw, th] = targetSize(bmp.width, bmp.height);
        const cv = document.createElement('canvas');
        cv.width = tw; cv.height = th;
        const ctx = cv.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        if (fmtSel.sel.value === 'jpeg' || (fmtSel.sel.value === 'keep' && /jpe?g/.test(f.type))) {
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, tw, th);
        }
        ctx.drawImage(bmp, 0, 0, tw, th);
        let mime = f.type || 'image/png';
        if (fmtSel.sel.value === 'jpeg') mime = 'image/jpeg';
        else if (fmtSel.sel.value === 'webp') mime = 'image/webp';
        else if (fmtSel.sel.value === 'png') mime = 'image/png';
        const q = Math.min(1, Math.max(0.3, parseFloat(qIn.input.value) || 0.85));
        const blob = await new Promise(r => cv.toBlob(r, mime, q));
        if (!blob) { out.append(note('「' + f.name + '」编码失败，换个输出格式试试')); continue; }
        let u8 = new Uint8Array(await blob.arrayBuffer());
        const dpi = parseFloat(dpiIn.input.value);
        if (isFinite(dpi) && dpi >= 20) {
          u8 = /png/.test(mime) ? pngWithDPI(u8, dpi) : jpegWithDPI(u8, dpi);
        }
        const ext = /png/.test(mime) ? 'png' : /webp/.test(mime) ? 'webp' : 'jpg';
        const base = f.name.replace(/\.[^.]+$/, '');
        results.push({ name: base + '-' + tw + 'x' + th + '.' + ext, u8: u8, mime: mime, w: tw, h: th, src: f.size, oW: bmp.width, oH: bmp.height });
        bmp.close && bmp.close();
      }
      render();
    }

    function render() {
      out.textContent = '';
      if (!results.length) { info.textContent = ''; return; }
      const total = results.reduce((a, r) => a + r.u8.length, 0);
      const srcTotal = results.reduce((a, r) => a + r.src, 0);
      info.textContent = results.length + ' 张处理完：' + kb(srcTotal) + ' → ' + kb(total)
        + (srcTotal ? '（' + (total <= srcTotal ? '省了 ' : '多了 ') + Math.abs(100 - total / srcTotal * 100).toFixed(1) + '%）' : '');
      const t = table(['文件', '原始尺寸', '输出尺寸', '体积', ''], results.map(r => [r.name, r.oW + '×' + r.oH, r.w + '×' + r.h, kb(r.u8.length), '']), [0]);
      t.querySelectorAll('tbody tr').forEach((tr, i) => {
        const td = tr.lastElementChild;
        const b = btn('下载', () => saveBlob(results[i].name, results[i].u8, results[i].mime), 'ghost');
        b.style.padding = '2px 10px';
        td.append(b);
      });
      out.append(t, btns(btn('全部下载', () => results.forEach((r, i) => setTimeout(() => saveBlob(r.name, r.u8, r.mime), i * 300)), 'primary')));
      out.append(note('全部在浏览器本地解码与重编码，图片不会上传到任何服务器。DPI 是往文件头里写的元数据（PNG 写 pHYs、JPEG 改 JFIF 密度），不改像素。'));
    }

    function syncFields() {
      const m = mode.sel.value;
      val.style.display = m === 'wh' ? 'none' : '';
      [wIn, hIn].forEach(f => { f.style.display = m === 'wh' ? '' : 'none'; });
    }
    mode.sel.addEventListener('change', syncFields);
    pick.addEventListener('change', process);
    [val.input, wIn.input, hIn.input, qIn.input, dpiIn.input].forEach(i => i.addEventListener('change', () => { if (results.length) process(); }));
    fmtSel.sel.addEventListener('change', () => { if (results.length) process(); });

    const dz = el('div', 'drop');
    dz.textContent = '把图片拖到这里，或点上面的「选择图片」';
    ['dragover', 'dragenter'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('on'); }));
    ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('on'); }));
    dz.addEventListener('drop', async e => {
      const fs = [...(e.dataTransfer.files || [])];
      if (!fs.length) return;
      /* 拖入的文件塞进 input 拿不到，这里直接处理 */
      pick.files = (() => { const dt = new DataTransfer(); fs.forEach(f => dt.items.add(f)); return dt.files; })();
      process();
    });

    root.append(row(pick), mode, row(val, wIn, hIn), row(fmtSel, qIn, dpiIn), dz, info, out);
    syncFields();
    render();
  }

  /* ---------- 二维码 ---------- */
  function qrUI(root) {
    const src = area('内容（每行生成一张；中文会自动按 UTF-8 编码）',
      'https://web-page.879229764.xyz/tools/index.html\n设备编号 A-01 / 116.391,39.907', 4);
    const ecc = selectField('容错级别', [
      { value: 'L', label: 'L（7%，码最简单）' }, { value: 'M', label: 'M（15%，默认）' },
      { value: 'Q', label: 'Q（25%）' }, { value: 'H', label: 'H（30%，可加 logo）' }
    ], 'M');
    const scaleIn = textField('每格像素', '8', '8', 'number');
    const marginIn = textField('边距（格）', '4', '4', 'number');
    const fgIn = textField('前景色', '#1b1917', '#1b1917');
    const bgIn = textField('背景色', '#ffffff', '#ffffff');
    const out = el('div');
    const info = el('p', 'note');

    function draw(text) {
      const q = qrcode(0, ecc.sel.value);
      q.addData(text);
      q.make();
      const n = q.getModuleCount();
      const cell = Math.max(1, Math.min(20, parseInt(scaleIn.input.value, 10) || 8));
      const mg = Math.max(0, Math.min(16, parseInt(marginIn.input.value, 10) || 0));
      const size = (n + mg * 2) * cell;
      const cv = document.createElement('canvas');
      cv.width = size; cv.height = size;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = bgIn.input.value || '#fff';
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = fgIn.input.value || '#000';
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (q.isDark(r, c)) ctx.fillRect((c + mg) * cell, (r + mg) * cell, cell, cell);
        }
      }
      return { cv, n, size };
    }

    function run() {
      out.textContent = '';
      const lines = src.ta.value.split(/\r?\n/).map(s => s).filter(s => s.trim() !== '');
      if (!lines.length) { info.textContent = '写点内容，比如一个网址'; return; }
      const wrap = el('div', 'qrs');
      let ok = 0;
      lines.slice(0, 40).forEach((line, i) => {
        const item = el('div', 'qritem');
        try {
          const { cv, n, size } = draw(line);
          cv.style.width = Math.min(220, size) + 'px';
          cv.style.height = 'auto';
          item.append(cv);
          item.append(el('div', 'note', '版本 ' + (Math.floor((n - 21) / 4) + 1) + ' · ' + n + '×' + n + ' 模块 · ' + size + 'px'));
          const rowBtns = el('div', 'btns');
          const nm = 'qr-' + String(i + 1).padStart(2, '0') + '.png';
          rowBtns.append(btn('下载 PNG', () => cv.toBlob(b => saveBlob(nm, b, 'image/png')), 'ghost'));
          rowBtns.append(btn('复制内容', () => TT.copyText(line).then(ok2 => { if (!ok2) alert('复制失败'); }), 'ghost'));
          item.append(rowBtns);
          ok++;
        } catch (e) {
          item.append(note('这行生成不了：' + e.message + '<br>' + (line.length > 24 ? line.slice(0, 24) + '…' : line)));
        }
        wrap.append(item);
      });
      out.append(wrap);
      if (lines.length > 40) out.append(note('只画了前 40 行（再多就看不清了），其余内容还在框里。'));
      info.textContent = ok + ' 张二维码，全部本地生成';
    }

    src.ta.addEventListener('input', run);
    [ecc.sel].forEach(s => s.addEventListener('change', run));
    [scaleIn.input, marginIn.input, fgIn.input, bgIn.input].forEach(i => i.addEventListener('input', run));
    root.append(src, row(ecc, scaleIn, marginIn), row(fgIn, bgIn), info, out,
      note('纯前端生成，内容不出这台设备。容错级别越高越「抗脏」，但同样内容会更密；要给码上贴 logo 就用 H。'));
    run();
  }

  TT.add([
    {
      id: 'kml-gpx', cat: '数据与格式', icon: '🧭', title: 'KML / GPX 互转',
      desc: '导入 KML、GPX 解析出点线面（含长度面积），也能把坐标生成 KML / GPX 文件。',
      kw: 'kml gpx kmz 奥维 谷歌地球 google earth 手簿 轨迹 航点 导出 导入 坐标',
      ui: kmlUI
    },
    {
      id: 'img-resize', cat: '图片与媒体', icon: '🖼', title: '图片压缩与缩放',
      desc: '本地批量压缩、改尺寸、转格式，还能往文件头写 DPI，图片不上传。',
      kw: 'image 图片 压缩 缩放 尺寸 分辨率 dpi jpeg webp png 批量 转换 改大小',
      ui: imgResizeUI
    },
    {
      id: 'qrcode', cat: '图片与媒体', icon: '▩', title: '二维码生成',
      desc: '文本、网址、坐标都能生成二维码，可调容错级别与配色，支持批量与存 PNG。',
      kw: 'qr qrcode 二维码 生成 扫码 网址 名片 批量 图片',
      ui: qrUI
    },
    {
      id: 'json', cat: '数据与格式', icon: '{ }', title: 'JSON 格式化',
      desc: '美化、压缩、校验；顺手看键数、深度和字节点数。',
      kw: 'json format 美化 压缩 校验',
      ui(root) {
        const a = area('JSON', '{"a":1}', 12);
        a.ta.value = '{"name":"小网页集","tools":58,"tags":["工具","离线"],"nested":{"ok":true}}';
        const ind = selectField('缩进', [{ value: '2', label: '2 空格' }, { value: '4', label: '4 空格' }, { value: 'tab', label: 'Tab' }], '2');
        const out = outArea('结果', 12);
        const info = el('div', 'note');
        function parse() {
          return JSON.parse(a.ta.value);
        }
        function pretty() {
          const obj = parse();
          const pad = ind.sel.value === 'tab' ? '\t' : Number(ind.sel.value);
          out.ta.value = JSON.stringify(obj, null, pad);
          let keys = 0, maxDepth = 0;
          (function walk(v, d) {
            maxDepth = Math.max(maxDepth, d);
            if (Array.isArray(v)) v.forEach(x => walk(x, d + 1));
            else if (v && typeof v === 'object') Object.keys(v).forEach(k => { keys++; walk(v[k], d + 1); });
          })(obj, 1);
          info.textContent = '校验通过 · 键 ' + keys + ' 个 · 最大层级 ' + maxDepth + ' · ' + new TextEncoder().encode(JSON.stringify(obj)).length + ' 字节（压缩后）';
        }
        function minify() {
          out.ta.value = JSON.stringify(parse());
        }
        /* 按钮也要兜住解析失败：以前点「美化 / 压缩」遇到坏 JSON 会直接抛异常，页面只报错不提示 */
        function safe(fn) {
          return function () {
            try { fn(); return; } catch (e) {
              out.ta.value = '';
              info.textContent = '不是合法 JSON：' + e.message;
            }
          };
        }
        function run() {
          info.textContent = '';
          try { pretty(); } catch (e) { out.ta.value = ''; info.textContent = '不是合法 JSON：' + e.message; }
        }
        a.ta.addEventListener('input', run);
        ind.sel.addEventListener('change', run);
        root.append(row(ind), a, btns(btn('美化', safe(pretty), 'primary'), btn('压缩', safe(minify)), copyBtn(() => out.ta.value), btn('下载 .json', () => download('data.json', out.ta.value, 'application/json'), 'ghost')), out, info);
        run();
      }
    },
    {
      id: 'json-yaml', cat: '数据与格式', icon: '⇄', title: 'JSON ↔ YAML',
      desc: '两边互相转，常见结构都认（嵌套、数组、引号、数字、布尔）。',
      kw: 'yaml json yml 转换',
      ui(root) {
        const dir = selectField('方向', [{ value: 'j2y', label: 'JSON → YAML' }, { value: 'y2j', label: 'YAML → JSON' }], 'j2y');
        const a = area('输入', '', 12);
        a.ta.value = '{\"name\":\"小网页集\",\"tools\":53,\"tags\":[\"工具\",\"离线\"]}';
        const out = outArea('输出', 12);
        function run() {
          try {
            if (dir.sel.value === 'j2y') {
              out.ta.value = yamlDump(JSON.parse(a.ta.value)).replace(/^\n/, '');
            } else {
              out.ta.value = JSON.stringify(yamlParse(a.ta.value), null, 2);
            }
          } catch (e) {
            out.ta.value = '转换失败：' + e.message;
          }
        }
        a.ta.addEventListener('input', run);
        dir.sel.addEventListener('change', run);
        root.append(row(dir), a, btns(copyBtn(() => out.ta.value)), out,
          note('YAML 解析是精简版：覆盖常见的映射、数组、注释、引号与行内数组，复杂的锚点/多文档暂不支持。'));
        run();
      }
    },
    {
      id: 'json-csv', cat: '数据与格式', icon: '▦', title: 'JSON ↔ CSV ↔ Markdown',
      desc: '对象数组、CSV / TSV、Markdown 表格三种表格形式互转，自动取键名当表头。',
      kw: 'csv tsv json excel 表格 markdown md 互转 导出',
      ui(root) {
        const dir = selectField('方向', [
          { value: 'j2c', label: 'JSON 数组 → CSV' },
          { value: 'c2j', label: 'CSV / TSV → JSON' },
          { value: 'j2m', label: 'JSON 数组 → Markdown 表格' },
          { value: 'm2j', label: 'Markdown 表格 → JSON' }
        ], 'j2c');
        const a = area('输入', '[{"a":1,"b":2}] 或 a,b\\n1,2 或 | a | b | 表格', 12);
        const out = outArea('输出', 12);

        /* Markdown 表格：表头 + 分隔行 + 数据行 */
        function mdDump(rows) {
          if (!rows.length) return '';
          const esc = v => String(v == null ? '' : v).replace(/\|/g, '\\|').replace(/\n/g, ' ');
          const head = rows[0].map(esc);
          const lines = ['| ' + head.join(' | ') + ' |', '| ' + head.map(() => '---').join(' | ') + ' |'];
          rows.slice(1).forEach(r => {
            const cells = head.map((_, i) => esc(r[i]));
            lines.push('| ' + cells.join(' | ') + ' |');
          });
          return lines.join('\n');
        }
        function mdParse(text) {
          const rows = [];
          /* 按「没被转义的竖线」切列，转义过的 \| 留在单元格里 */
          const cellSplit = s => {
            const out = [];
            let cur = '';
            for (let i = 0; i < s.length; i++) {
              if (s[i] === '\\' && s[i + 1] === '|') { cur += '|'; i++; }
              else if (s[i] === '|') { out.push(cur); cur = ''; }
              else cur += s[i];
            }
            out.push(cur);
            return out;
          };
          text.split(/\r?\n/).forEach(line => {
            let s = line.trim();
            if (!s || s[0] !== '|') return;
            s = s.replace(/^\|/, '').replace(/\|$/, '');
            const cells = cellSplit(s).map(c => c.trim());
            if (cells.every(c => /^:?-{2,}:?$/.test(c))) return;   /* 分隔行 */
            rows.push(cells);
          });
          return rows;
        }
        function tabParse(text) {
          /* 没有逗号但有制表符时当 TSV 读（从 Excel 复制出来的就是这种） */
          return csvParse(text.indexOf(',') < 0 && text.indexOf('\t') >= 0 ? text.replace(/\t/g, ',') : text);
        }
        function rowsToJson(rows) {
          if (!rows.length) throw new Error('没读到数据');
          const head = rows[0];
          return JSON.stringify(rows.slice(1).map(r => {
            const o = {};
            head.forEach((h, i) => {
              const v = r[i];
              o[h] = v != null && v !== '' && !isNaN(v) && /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v;
            });
            return o;
          }), null, 2);
        }

        function run() {
          try {
            const d = dir.sel.value;
            if (d === 'j2c' || d === 'j2m') {
              const arr = JSON.parse(a.ta.value);
              if (!Array.isArray(arr)) throw new Error('需要是数组');
              const keys = [...new Set(arr.flatMap(o => Object.keys(o || {})))];
              const rows = [keys, ...arr.map(o => keys.map(k => o ? o[k] : ''))];
              out.ta.value = d === 'j2c' ? csvDump(rows) : mdDump(rows);
            } else {
              const rows = d === 'c2j' ? tabParse(a.ta.value) : mdParse(a.ta.value);
              out.ta.value = rowsToJson(rows);
            }
          } catch (e) {
            out.ta.value = '转换失败：' + e.message;
          }
        }
        a.ta.addEventListener('input', run);
        dir.sel.addEventListener('change', run);
        root.append(row(dir), a, btns(copyBtn(() => out.ta.value)), out,
          note('Markdown 表格里的 <code>|</code> 会自动转义成 <code>\\|</code>；从 Excel 直接粘过来的是制表符分隔，也能认。'));
        run();
      }
    },
    {
      id: 'json-toml', cat: '数据与格式', icon: '⚙', title: 'JSON ↔ TOML',
      desc: '配置文件的两种写法互换，简单层级够用。',
      kw: 'toml json 配置',
      ui(root) {
        const dir = selectField('方向', [{ value: 'j2t', label: 'JSON → TOML' }, { value: 't2j', label: 'TOML → JSON' }], 'j2t');
        const a = area('输入', '', 12);
        a.ta.value = '{\"name\":\"demo\",\"port\":8080,\"server\":{\"host\":\"0.0.0.0\"}}';
        const out = outArea('输出', 12);
        function run() {
          try {
            if (dir.sel.value === 'j2t') out.ta.value = tomlDump(JSON.parse(a.ta.value));
            else out.ta.value = JSON.stringify(tomlParse(a.ta.value), null, 2);
          } catch (e) {
            out.ta.value = '转换失败：' + e.message;
          }
        }
        a.ta.addEventListener('input', run);
        dir.sel.addEventListener('change', run);
        root.append(row(dir), a, btns(copyBtn(() => out.ta.value)), out);
        run();
      }
    },
    {
      id: 'xml', cat: '数据与格式', icon: '</>', title: 'XML 格式化',
      desc: '缩进美化、压缩成一行。',
      kw: 'xml format 美化',
      ui(root) {
        const a = area('XML', '<a><b>1</b></a>', 10);
        a.ta.value = '<root><item id="1">A</item><item id="2">B</item></root>';
        const out = outArea('结果', 10);
        function run() {
          /* 以前这里把异常静默吞掉：非法 XML 只是结果框空白，看不出为什么，现在把原因写出来 */
          try { out.ta.value = xmlFormat(a.ta.value); }
          catch (e) { out.ta.value = '格式化失败：' + (e.message || e); }
        }
        a.ta.addEventListener('input', run);
        root.append(a, btns(btn('美化', run, 'primary'), btn('压缩', () => {
          try { xmlFormat(a.ta.value); } catch (e) { out.ta.value = '格式化失败：' + (e.message || e); return; }
          out.ta.value = a.ta.value.replace(/>\s+</g, '><').trim();
        }), copyBtn(() => out.ta.value)), out);
        run();
      }
    },
    {
      id: 'xml-json', cat: '数据与格式', icon: '↔', title: 'XML ↔ JSON',
      desc: '属性变 @key，文本变 #text，同名子节点自动变数组。',
      kw: 'xml json',
      ui(root) {
        const dir = selectField('方向', [{ value: 'x2j', label: 'XML → JSON' }, { value: 'j2x', label: 'JSON → XML（简单结构）' }], 'x2j');
        const a = area('输入', '', 10);
        a.ta.value = '<root><item id="1">A</item><item id="2">B</item></root>';
        const out = outArea('输出', 10);
        function run() {
          try {
            if (dir.sel.value === 'x2j') {
              const doc = new DOMParser().parseFromString(a.ta.value, 'application/xml');
              if (doc.querySelector('parsererror')) throw new Error('XML 语法有错');
              const rootEl = doc.documentElement;
              out.ta.value = JSON.stringify({ [rootEl.tagName]: xmlToJson(rootEl) }, null, 2);
            } else {
              const obj = JSON.parse(a.ta.value);
              const key = Object.keys(obj)[0];
              const walk = (name, v) => {
                if (v == null || typeof v !== 'object') return '<' + name + '>' + (v == null ? '' : v) + '</' + name + '>';
                if (Array.isArray(v)) return v.map(x => walk(name, x)).join('');
                const attrs = Object.keys(v).filter(k => k.startsWith('@')).map(k => ' ' + k.slice(1) + '="' + v[k] + '"').join('');
                const kids = Object.keys(v).filter(k => !k.startsWith('@') && k !== '#text').map(k => walk(k, v[k])).join('');
                const text = v['#text'] != null ? v['#text'] : (kids ? '' : '');
                return '<' + name + attrs + '>' + text + kids + '</' + name + '>';
              };
              out.ta.value = '<?xml version="1.0" encoding="UTF-8"?>\n' + walk(key, obj[key]);
            }
          } catch (e) {
            out.ta.value = '转换失败：' + e.message;
          }
        }
        a.ta.addEventListener('input', run);
        dir.sel.addEventListener('change', run);
        root.append(row(dir), a, btns(copyBtn(() => out.ta.value)), out);
        run();
      }
    },
    {
      id: 'md-html', cat: '数据与格式', icon: 'M↓', title: 'Markdown ↔ HTML',
      desc: '标题、列表、链接、图片、粗斜体、代码块、引用，够日常写东西。',
      kw: 'markdown html md',
      ui(root) {
        const dir = selectField('方向', [{ value: 'm2h', label: 'Markdown → HTML' }, { value: 'h2m', label: 'HTML → Markdown' }], 'm2h');
        const a = area('输入', '# 标题\n\n- 一\n- 二', 12);
        a.ta.value = '# 标题\n\n- 一\n- 二\n\n**粗体** 和 [链接](https://example.com)';
        const out = outArea('输出', 12);
        function run() {
          try {
            out.ta.value = dir.sel.value === 'm2h' ? mdToHtml(a.ta.value) : htmlToMd(a.ta.value);
          } catch (e) { out.ta.value = '转换失败：' + e.message; }
        }
        a.ta.addEventListener('input', run);
        dir.sel.addEventListener('change', run);
        root.append(row(dir), a, btns(copyBtn(() => out.ta.value)), out);
        run();
      }
    },
    {
      id: 'sql', cat: '数据与格式', icon: '🗄', title: 'SQL 格式化',
      desc: '按关键字断行、关键字大写，长 SQL 一眼看清结构。',
      kw: 'sql format 美化',
      ui(root) {
        const a = area('SQL', 'select a,b from t where a=1 and b=2 order by a desc', 10);
        a.ta.value = 'select a,b from t where a=1 and b=2 order by a desc';
        const out = outArea('结果', 12);
        function run() {
          try { out.ta.value = sqlFormat(a.ta.value); } catch (e) { out.ta.value = ''; }
        }
        a.ta.addEventListener('input', run);
        root.append(a, btns(btn('格式化', run, 'primary'), copyBtn(() => out.ta.value)), out);
        run();
      }
    },
    {
      id: 'cron', cat: '数据与格式', icon: '⏱', title: 'Cron 表达式',
      desc: '把 5 段 cron 翻译成人话，并算出接下来几次触发时间。',
      kw: 'cron 定时 表达式',
      ui(root) {
        const inp = textField('Cron', '*/5 * * * *', '*/5 * * * *');
        const out = el('div');
        function run() {
          out.textContent = '';
          try {
            const lines = describeCron(inp.input.value);
            out.append(table(['字段', '值', '含义'], lines.map(l => [l[0], l[1], l[2]]), [1, 2]));
            const next = nextRuns(inp.input.value, 5);
            if (next.length) {
              out.append(table(['接下来触发'], next.map(d => [d.toLocaleString('zh-CN')]), [0]));
            }
          } catch (e) {
            out.append(note('表达式不对：' + e.message));
          }
        }
        inp.input.addEventListener('input', run);
        root.append(inp, btns(btn('解析', run, 'primary')), out,
          note('按本机时区计算。仅支持 5 段（分 时 日 月 周），带秒的 6 段表达式请去掉第一段。'));
        run();
      }
    }
  ]);
})();
