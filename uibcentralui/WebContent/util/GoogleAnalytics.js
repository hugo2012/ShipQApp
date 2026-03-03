sap.ui.define([
	"sap/base/Log",
	"sap/ui/base/Object"
], function (Log, Object) {
	"use strict";

	return Object.extend("com.bosch.uib.rb0g.uib_central_ui.util.GoogleAnalytics", {
		INBOX_TEXT: "Inbox",
		OUTBOX_TEXT: "Outbox",
		EXPERT_VIEW_TEXT: "Expert View",
		ELAPSED_TIME_DATA: [],
		ERROR_MESSAGE_RULES: [{
			p: /(.*) Balance: (.*)/g,
			r: "$1"
		}],

		constructor: function (oViewMode) {
			this._oViewMode = oViewMode;
		},
		_findIndexByProperty: function (aData, sKey, sValue) {
			for (var i = 0; i < aData.length; i++) {
				if (aData[i][sKey] === sValue) {
					return i;
				}
			}
			return -1;
		},
		_getModeType: function () {
			var sResult = this.INBOX_TEXT;
			if (this._oViewMode.outbox) {
				sResult = this.OUTBOX_TEXT;
			} else if (this._oViewMode.expert) {
				sResult = this.EXPERT_VIEW_TEXT;
			}
			return sResult;
		},
		_getUserLocation: function (sEmail) {
			var sResult = "others";
			if (!sEmail || sEmail.length === 0) {
				return sResult;
			}
			var rSubDomain = /.+@(.*).bosch.com/;
			var aMatch = sEmail.match(rSubDomain);
			if (aMatch && aMatch.length > 1) {
				sResult = aMatch[1];
			}
			return sResult;
		},
		_logElapsedTime: function (iStartTime, iEndTime, sKey) {
			if (!iStartTime || !iEndTime || !sKey) {
				return;
			}
			var sLogLevel = Log.getLevel();
			if (sLogLevel !== Log.Level.INFO) {
				Log.setLevel(Log.Level.INFO);
			}
			var iElapsedTime = iEndTime - iStartTime;
			Log.info("GA: " + sKey + " loaded in " + iElapsedTime + "ms.");
			Log.setLevel(sLogLevel);
		},
		_sendGaEvent: function (oEvent) {
			if (!window.dataLayer) {
				return;
			}
			window.dataLayer.push(function () {
				this.reset();
			});
			oEvent.event = "GAEvent";
			window.dataLayer.push(oEvent);
		},
		setAdditionalDetail: function (oData) {
			this._oAdditionalDetail = oData;
		},
		_getItemData: function () {
			var oResult = null;
			if (!this._oAdditionalDetail) {
				return oResult;
			}
			var sUserId = sap.ushell.Container.getUser().getId();
			var sUserLocation = this._getUserLocation(sap.ushell.Container.getUser().getEmail());
			var oDateFormat = sap.ui.core.format.DateFormat.getDateTimeInstance({
				pattern: "dd/MM/yyyy HH:mm:ss.mm"
			});
			var sDateTime = oDateFormat.format(new Date());
			oResult = {
				userId: sUserId,
				userLocation: sUserLocation,
				systemName: this._oAdditionalDetail.SystemName,
				dateTime: sDateTime,
				taskDefinitionName: this._oAdditionalDetail.TaskDefinitionName,
				instanceId: this._oAdditionalDetail.InstanceID,
				taskName: this._oAdditionalDetail.TaskTitle,
				modeType: this._getModeType()
			};
			return oResult;
		},
		startTracking: function (sKey) {
			var iIndex = this._findIndexByProperty(this.ELAPSED_TIME_DATA, "key", sKey);
			var oObject = {
				"key": sKey,
				"startTime": Date.now()
			};
			if (iIndex > -1) {
				this.ELAPSED_TIME_DATA[iIndex] = oObject;
			} else {
				this.ELAPSED_TIME_DATA.push(oObject);
			}
		},
		endTracking: function (sKey) {
			var iIndex = this._findIndexByProperty(this.ELAPSED_TIME_DATA, "key", sKey);
			if (iIndex === -1) {
				return;
			}
			var iStartTime = this.ELAPSED_TIME_DATA[iIndex].startTime;
			var iEndTime = Date.now();
			var iElapsedTime = iEndTime - iStartTime;
			this._logElapsedTime(iStartTime, iEndTime, sKey);
			var oEvent = this._getItemData();
			if (oEvent && !isNaN(iElapsedTime) && iElapsedTime >= 0) {
				var iGaStartTime, iGaEndTime;
				iGaStartTime = Date.now();
				oEvent.eventCategory = "uib_loading_time";
				oEvent.eventAction = "uib_app_loading";
				oEvent.eventLabel = this.ELAPSED_TIME_DATA[iIndex].key;
				oEvent.action = this.ELAPSED_TIME_DATA[iIndex].key;
				oEvent.elapsedTime = iElapsedTime.toString();
				oEvent.viewName = "Detail View";
				this._sendGaEvent(oEvent);
				iGaEndTime = Date.now();
				this._logElapsedTime(iGaStartTime, iGaEndTime, "window.gtag");
			}
		},
		filterErrorMessage: function (sInput, aRules) {
			var sResult = sInput.trim();
			for (var i = 0; i < aRules.length; i++) {
				sResult = sResult.replace(aRules[i].p, aRules[i].r);
			}
			return sResult;
		},
		handleErrorResponse: function (oParameters) {
			var sContentType = oParameters.response && oParameters.response.headers && oParameters.response.headers["Content-Type"] ?
				oParameters.response.headers["Content-Type"] : "";
			var sResponse = oParameters.response && oParameters.response.responseText ? oParameters.response.responseText : "";
			if (!sContentType || !sResponse) {
				return;
			}
			var oError;
			if (sContentType.indexOf("json") !== -1) {
				oError = this.parseJsonErrorResponse(sResponse);
			} else if (sContentType.indexOf("xml") !== -1) {
				oError = this.parseXmlErrorResponse(sResponse);
			} else if (sContentType.indexOf("html") !== -1) {
				oError = this.parseHtmlErrorResponse(sResponse);
			} else if (sContentType.indexOf("plain") !== -1) {
				oError = this.parseTextErrorResponse(sResponse);
			} else {
				return;
			}
			var sServiceUrl = oParameters.url;
			var oEvent = this._getItemData();
			if (oEvent) {
				var iGaStartTime, iGaEndTime;
				iGaStartTime = Date.now();
				oEvent.eventCategory = "uib_app_error";
				oEvent.eventAction = "uib_app_error";
				oEvent.eventLabel = "Error";
				oEvent.action = "Error";
				oEvent.viewName = "Central UI App";
				oEvent.serviceUrl = sServiceUrl;
				oEvent.errorCode = oError.code;
				oEvent.errorMessage = this.filterErrorMessage(oError.message, this.ERROR_MESSAGE_RULES);
				this._sendGaEvent(oEvent);
				iGaEndTime = Date.now();
				this._logElapsedTime(iGaStartTime, iGaEndTime, "window.gtag");
			}
		},
		parseJsonErrorResponse: function (sResponse) {
			var oError = {
				code: "(not set)",
				message: "(not set)"
			};
			var oJson = this.parseJson(sResponse);
			if (!oJson) {
				return oError;
			}
			if (oJson.error) {
				oError.code = oJson.error.code ? oJson.error.code : "(not set)";
				oError.message = oJson.error.message && oJson.error.message.value ? oJson.error.message.value : "(not set)";
			}
			if (oJson.error.innererror && oJson.error.innererror.errordetails && oJson.error.innererror.errordetails.length > 0) {
				oError.code = oJson.error.innererror.errordetails[0].code ? oJson.error.innererror.errordetails[0].code : "(not set)";
				oError.message = oJson.error.innererror.errordetails[0].message ? oJson.error.innererror.errordetails[0].message : "(not set)";
			}
			return oError;
		},
		parseXmlErrorResponse: function (sResponse) {
			var oError = {
				code: "(not set)",
				message: "(not set)"
			};
			var oXml = this.parseXml(sResponse);
			if (!oXml) {
				return oError;
			}
			var sParsedErrorCode = jQuery(oXml).find("error > code").text();
			var sParsedErrorMessage = jQuery(oXml).find("error > message").text();
			if (sParsedErrorCode) {
				oError.code = sParsedErrorCode;
			}
			if (sParsedErrorMessage) {
				oError.message = sParsedErrorMessage;
			}
			return oError;
		},
		parseHtmlErrorResponse: function (sResponse) {
			var oError = {
				code: "(not set)",
				message: "(not set)"
			};
			var rErrorCode = /0[xX][0-9a-fA-F]+/g;
			var oDOM = jQuery(jQuery.parseHTML(sResponse));
			var aMatches = sResponse.match(rErrorCode);
			var sParsedErrorMessage = oDOM.filter("title").text();
			if (aMatches && aMatches.length > 0) {
				oError.code = aMatches[0];
			}
			if (sParsedErrorMessage) {
				oError.message = sParsedErrorMessage;
			}
			return oError;
		},
		parseTextErrorResponse: function (sResponse) {
			var oError = {
				code: "(not set)",
				message: "(not set)"
			};
			oError.message = sResponse;
			return oError;
		},
		parseJson: function (sJson) {
			try {
				var oResult = JSON.parse(sJson);
				if (oResult && typeof oResult === "object") {
					return oResult;
				}
			} catch (oError) {
				return false;
			}
			return false;
		},
		parseXml: function (sXml) {
			try {
				var oResult = jQuery.parseXML(sXml);
				if (oResult && typeof oResult === "object") {
					return oResult;
				}
			} catch (oError) {
				return false;
			}
			return false;
		}
	});
}, true);