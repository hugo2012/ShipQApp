sap.ui.define([
	"com/noveco/pmwb/utils/Util",
	"sap/m/MessageBox",
	"sap/ui/core/Fragment",
	"sap/ui/core/message/Message",
	"sap/ui/core/library",
	"sap/ui/core/ws/SapPcpWebSocket",
], function (Util, MessageBox, Fragment, Message, library, SapPcpWebSocket) {
	"use strict";
	const mSocket = {};

	return {
		initSrvMessages: function (context, oView) {

			this._context = context;
			this._this = this;

			this._context.byId("messageClear").attachPress(function () {
				sap.ui.getCore().getMessageManager().removeAllMessages();
			});

			this._context.byId("messagePopover").attachPress((oEvent) => {
				this._getMessagePopover().openBy(oEvent.getSource());
			});

			this.initWebsocketNotification();

			// set message model
			const oMessageManager = sap.ui.getCore().getMessageManager();
			this._context.getView().setModel(oMessageManager.getMessageModel(), "message");

			// activate automatic message generation for complete view
			oMessageManager.registerObject(oView, true);

			this._context.mainModel().attachMessageChange((oEvent) => {

				if (oEvent.getParameter("newMessages").length > 0) {

					const messageCode = oEvent.getParameter("newMessages")[0].getCode();
					const message = oEvent.getParameter("newMessages")[0].getMessage();
					const errorMessage = oEvent.getParameter("newMessages").find(x => x.getType() === "Error");
					const messageType = oEvent.getParameter("newMessages")[0].getType();

					if (errorMessage) {
						this._this.hide();
						Util.setBusyTreePanel(false);
						Util.setBusyTabPanel(false);

						if (messageCode.indexOf("NOVECO") < 0) // check if program generated message
						{
							this._context.mainModel().callFunction(
								"/backendfunction", {
								method: "GET",
								urlParameters: {
									Action: "CONNECTION",
									Name: "CONNECTION",
									Value: "X"
								},
								success: (oData, response) => {
									// Testing connection
									if (oData.results[0].Value === "0 ") {
										const msg = this._context.getOwnerComponent().getModel("i18n").getResourceBundle().getText("connectionLost");
										Util.showMsg(msg, "Error");
									}
								}
							});
						}
					}
					const novecoMessage = messageCode?.includes("NOVECO");
					const msgCode = novecoMessage ? messageCode.split("/") : null;
					const isDialog = novecoMessage ? msgCode[2] === "001" : null;
					const isReturnErrorTab = novecoMessage ? msgCode[2] === "002" : null;
					const actionName = novecoMessage ? msgCode[1] : null;
					console.log(msgCode);
					if (isDialog) {
						const oModel = this._context.mainModel();
						switch (actionName) {
							case "fcast_neg":
								const bCompact = !!this._context.getView().$().closest(".sapUiSizeCompact").length;
								MessageBox.confirm(
									message, {
									styleClass: bCompact ? "sapUiSizeCompact" : "",
									onClose: (oAction) => {
										const oUrlParameters = Util.getFcastChgParam();
										oUrlParameters.Parameter1 = oAction === "OK" ? "J" : "N";
										oModel.callFunction(
											"/actionForecast", {
											method: "GET",
											urlParameters: oUrlParameters,
											success: (oData, response) => {
												sap.ui.getCore().getEventBus().publish("Main", "RefreshForecast", this._context);
											},
										});
									}
								}
								);
								return;
							case "future_period":
								if (sap.ui.getCore().byId("idPlnPeriodDialog")) {
									let destroyDialog = sap.ui.getCore().byId("idPlnPeriodDialog");
									destroyDialog.destroy();
									destroyDialog = null;
								}
								let dialog = new sap.m.Dialog("idPlnPeriodDialog", {
									type: "Message",
									resizable: false,
									content: new sap.m.Text({
										text: message
									}),
									afterClose: function () {
										console.log("afterClose");
										dialog.destroy();
										dialog = null;
									}
								});
								const rollOverButton = new sap.m.Button({
									text: "Roll Over",
									press: () => {
										oModel.callFunction(
											"/backendfunction", {
											method: "GET",
											urlParameters: {
												Action: "SET_GLOBAL_VAR",
												Name: "GV_ROLL_OVER",
												Value: "X"
											},
											success: (oData) => {
												this._context.loadProjectData(Util.getProjectId());
											}
										});
										dialog.close();
									}
								});
								const cancelButton = new sap.m.Button({
									text: "Cancel",
									press: () => {
										dialog.close();
										this.hide();
									}
								});
								dialog.removeAllButtons();
								dialog.addButton(rollOverButton);
								dialog.addButton(cancelButton);
								dialog.open();
								break;
							case "epm_copy":
								Fragment.load({
									name: "com.noveco.pmwb.view.f.copyPlanToForecast",
									controller: this._context
								}).then(function (oDialog) {
									this._oIntervalDialog = oDialog;
									this._f4Model.setProperty("/dialogTitle", Util.resText("S12"));
									sap.ui.getCore().byId("idSrcVer").setValue(message.split(",")[0]);
									sap.ui.getCore().byId("idDstVer").setValue(message.split(",")[1]);
									sap.ui.getCore().byId("idCopyProject").setValue(Util.getProjectId());
									this._oIntervalDialog.setModel(this._f4Model);

									this._oIntervalDialog.addEventDelegate({
										onsapenter: function () {
											this.copyVersion();
										}
									}, this);

									this._oIntervalDialog.open();
								}.bind(this._context));
								return;
							default:
						}
					} else if (isReturnErrorTab) {

						const returnTab = JSON.parse(message);
						this._context._treeModel.setProperty("/retTable", returnTab);

						Fragment.load({
							name: "com.noveco.pmwb.view.f.returnTable",
							controller: this._context
						}).then(function (oFragment) {
							this._context._oRetError = oFragment;
							this._context.getView().addDependent(this._context._oRetError);
							this._context._oRetError.setModel(this._context._treeModel);
							this._context._oRetError.open();
						}.bind(this));

					} else {
						if (oEvent.getParameter("newMessages").length === 1) {
							Util.showMsg(message, messageType);
						}
					}
					sap.ui.getCore().getMessageManager().removeAllMessages();
				}
			});
		},

		_getMessagePopover: function () {
			// create popover lazily (singleton)
			if (!this._context._oMessagePopover) {
				// create popover lazily (singleton)
				this._context._oMessagePopover = sap.ui.xmlfragment(this._context.getView().getId(), "com.noveco.pmwb.view.f.MessagePopover", this._context);
				this._context.getView().addDependent(this._context._oMessagePopover);
			}
			return this._context._oMessagePopover;
		},

		showBusyDialog: function (sTitle) {
			// load BusyDialog fragment asynchronously
			if (!this._context._oBusyDialog) {
				Fragment.load({
					name: "com.noveco.pmwb.view.f.BusyDialog",
					controller: this._context
				}).then(function (oFragment) {
					this._context._oBusyDialog = oFragment;
					this._context.getView().addDependent(this._context._oBusyDialog);
					this._context._oBusyDialog.setTitle(sTitle);
					this._context._oBusyDialog.open();
				}.bind(this));
			} else {
				this._context._oBusyDialog.setTitle(sTitle);
				this._context._oBusyDialog.open();
			}
		},

		hide: function () {
			if (this._context._oBusyDialog) {
				this.messageHideDelay(this._context._oBusyDialog);
			}
		},

		show: function (sTitle) {
			this.showBusyDialog(sTitle);
		},

		messageHideDelay: function (oBusyDialog) {
			this.iTimeoutId = setTimeout(() => {
				if (oBusyDialog) { this._context._treeModel.setProperty("/message", ""); }
				oBusyDialog.close();
			}, 2000);
		},

		onDialogClosed: function (oEvent) {
			clearTimeout(this.iTimeoutId);
		},

		sendMessageMgr: function () {
			const MessageType = library.MessageType;
			const oMessage = new Message({
				message: "My generated success message",
				type: MessageType.Success,
				target: "/",
				processor: this._context.getView().getModel()
			});
			sap.ui.getCore().getMessageManager().addMessages(oMessage);
		},

		initWebsocketNotification: function () {

			if (!this.checkWebsocketSupport()) { return; }

			// jQuery.sap.require("sap.ui.core.ws.SapPcpWebSocket");

			const { protocol, host } = window.location;
			const webServiceProtocol = protocol === "https:" ? "wss:" : "ws:";
			const webSocketURI = `${webServiceProtocol}//${host}/sap/bc/apc/noveco/ui5_apc?channel_extension_id=`;
			const chanelId = "pmwb";

			console.log(webSocketURI);
			try {
				mSocket[chanelId] = new SapPcpWebSocket(webSocketURI + chanelId);
				mSocket[chanelId].attachOpen(function (e) {
					console.log("Websocket connection opened");
				});

				mSocket[chanelId].attachMessage(function (oEvent, i, b) {

					console.log("msg-" + oEvent.getParameter("data"));
					const app = this._context;
					if (oEvent.getParameter("data").length > 0) {
						if (!app._oBusyDialog.getDomRef()) {
							Util.showMsg(oEvent.getParameter("data"), null, null, 2000);
						} else {
							app._treeModel.setProperty("/message", oEvent.getParameter("data"));
						}
					}
				}.bind(this));

				mSocket[chanelId].attachError = function () {
					console.log("socket error");
				};

				mSocket[chanelId].attachClose = function () {
					console.log("closed");
				};

			} catch (exception) {
				console.log(exception);
			}

		},

		checkWebsocketSupport: function () {
			if (!sap.ui.Device.support.websocket) {
				const msg = this._context.getOwnerComponent().getModel("i18n").getResourceBundle().getText("webSocketNotSupported");
				Util.showMsg(msg);
				// Util.showMsg("Your SAPUI5 Version does not support WebSockets");
				return false;
			} else {
				return true;
			}
		},
	};
});