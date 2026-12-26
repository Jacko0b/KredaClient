/** Otwieranie i zamykanie okien dialogowych, których jsdom nie ma. Test okna wystarczy, że zaimportuje ten plik. */
HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
HTMLDialogElement.prototype.close = function () {
  this.open = false;
  this.dispatchEvent(new Event("close"));
};
